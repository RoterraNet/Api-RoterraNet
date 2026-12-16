const knex = require('../../01_Database/connection');
const {
	getUsersDB,
	signableFormsDB,
	signableFormsAssignmentsDB,
	signableFormsHistoryDB,
} = require('../../01_Database/database');

const crypto = require('crypto');

const getUsersAssignedToForm = async (req, res, next) => {
	/* Get all users with currently active form assignments with status = 1 ('Requested') or status = 2 ('In Review') */
	try {
		const { form_id } = req.query;

		// finds a form assignment ID for a given user_id and form_id in signableFormsAssignmentsDB with status = 1 or 2
		const queryAssignedUsers = () =>
			knex(signableFormsAssignmentsDB)
				.select(knex.raw('1'))
				.whereRaw(
					// table uses serial id, so max(id) -> latest row (since they shouldn't be
					// currently assigned the same form multiple times with status = 1 or 2)
					`${signableFormsAssignmentsDB}.id = (
							SELECT MAX(a2.id) 
							FROM ${signableFormsAssignmentsDB} a2
							WHERE a2.assigned_to = ${getUsersDB}.user_id
							AND a2.form_id = ?
							AND a2.status_id in (1, 2)
						)`,
					[form_id]
				);

		// for each user, if above query finds a row, then return True, else False
		const users = await knex(getUsersDB)
			.select(
				`${getUsersDB}.user_id`,
				`${getUsersDB}.preferred_name`,
				knex.raw(`CASE WHEN EXISTS (?) THEN True ELSE False END AS active_assignment`, [
					queryAssignedUsers(),
				])
			)
			.whereRaw(`${getUsersDB}.deleted = 0`)
			.orderBy('preferred_name');

		res.status(200).json({
			message: 'Users assigned to form successfully retrieved',
			color: 'success',
			data: users,
		});
	} catch (e) {
		console.log('Get users assigned to form error: ', e);
		next(e);
	}
};

const assignUsersToForm = async (req, res, next) => {
	/* Assign list of users to form with status = 1 ('Requested') */
	try {
		const { user_ids, form_id, form_url, assigned_by, assigned_on } = req.body;

		const rowsToInsert = user_ids.map((id) => {
			return {
				form_id: form_id,
				assigned_to: id,
				assigned_by: assigned_by,
				assigned_on: assigned_on,
				status_id: 1,
				latest_form_url: form_url,
			};
		});

		const result = await knex(signableFormsAssignmentsDB).insert(rowsToInsert);

		res.status(200).json({
			message: 'Forms successfully assigned to users',
			color: 'success',
		});
	} catch (e) {
		console.log('Form assignment error: ', e);
		next(e);
	}
};

const getUserForms = async (req, res, next) => {
	/* Get all of a user's forms where they are either the assigned_by or assigned_to or both
	includes active forms completed forms (status = 1, 2, or 3), excludes cancelled forms (status = 4) */
	try {
		const { user_id } = req.query;

		const dueFormsList = await knex(signableFormsAssignmentsDB)
			.select(
				`${signableFormsAssignmentsDB}.id as assignment_id`,
				`${signableFormsAssignmentsDB}.form_id`,
				`${signableFormsAssignmentsDB}.status_id`,
				`${signableFormsAssignmentsDB}.assigned_by`,
				`${signableFormsAssignmentsDB}.assigned_to`,
				`${signableFormsAssignmentsDB}.latest_form_url as url`,
				`${signableFormsAssignmentsDB}.completed_on`,
				`${signableFormsDB}.file_name`,
				'reviewer.preferred_name as assigned_by_preferred_name',
				'signer.preferred_name as assigned_to_preferred_name',
				'cosigner.preferred_name as cosigned_by_preferred_name'
			)
			.innerJoin(
				// include form_id
				signableFormsDB,
				`${signableFormsDB}.id`,
				`${signableFormsAssignmentsDB}.form_id`
			)
			.innerJoin(
				// include assigned_to preferred_name
				`${getUsersDB} as signer`,
				'signer.user_id',
				`${signableFormsAssignmentsDB}.assigned_to`
			)
			.leftJoin(
				// include assigned_by preferred_name
				`${getUsersDB} as reviewer`,
				'reviewer.user_id',
				`${signableFormsAssignmentsDB}.assigned_by`
			)
			.leftJoin(
				// include cosigner name (may or may not exist)
				`${getUsersDB} as cosigner`,
				'cosigner.user_id',
				`${signableFormsAssignmentsDB}.cosigned_by`
			)
			.whereNot('status_id', 4) // make sure is form not cancelled
			.where((builder) => {
				builder
					.where(`${signableFormsAssignmentsDB}.assigned_to`, user_id)
					.orWhere(`${signableFormsAssignmentsDB}.assigned_by`, user_id);
			})
			.orderBy('assigned_on', 'desc');

		res.status(200).json({
			message: 'Forms retrieved successfully',
			color: 'success',
			data: dueFormsList,
		});
	} catch (e) {
		console.log('Get forms error: ', e);
		next(e);
	}
};

const updateAssignedForm = async (req, res, next) => {
	/* Handle form update actions, including completion, re-requesting, and cancellation */
	try {
		const { update_type, assignment_id, form_url } = req.body;

		const now = new Date();

		switch (update_type) {
			case 'complete':
				const completed = await knex(signableFormsAssignmentsDB)
					.update({
						status_id: 3, // 'Complete'
						latest_form_url: form_url,

						completed_on: now,
					})
					.where({ id: assignment_id });
				break;

			case 're_request':
				// cancel current form
				const cancelCurrent = await knex(signableFormsAssignmentsDB)
					.update({
						status_id: 4, // 'Cancelled'
						latest_form_url: form_url,
						cancelled_on: now,
					})
					.where({ id: assignment_id })
					.returning(['form_id', 'assigned_to', 'assigned_by']);

				// get old form assignment info
				const { form_id, assigned_to, assigned_by } = cancelCurrent[0];

				// get originally assigned form_id
				const formInfo = await knex(signableFormsDB).select('url').where({ id: form_id });
				const { url } = formInfo[0];

				// create new assignment with same assignment info
				const newAssignment = await knex(signableFormsAssignmentsDB).insert({
					form_id: form_id,
					assigned_to: assigned_to,
					assigned_by: assigned_by,
					assigned_on: now,
					status_id: 1, // 'Requested'
					latest_form_url: url,
				});

				break;

			case 'cancel':
				const cancelled = await knex(signableFormsAssignmentsDB)
					.update({
						status_id: 4, // 'Cancelled'
						latest_form_url: form_url,
						cancelled_on: now,
					})
					.where({ id: assignment_id });
				break;

			default:
				throw error('Invalid update type: must be "complete", "re_request", or "cancel"');
		}

		res.status(200).json({
			message: 'Form updated successfully',
			color: 'success',
		});
	} catch (e) {
		console.log('Error updating form: ', e);
		next(e);
	}
};

const getFormToSign = async (req, res, next) => {
	/* Get form info for user to sign form; signer can be primary signer (assigned_to) or cosigner (assigned_by) */
	try {
		const { assignment_id, user_id } = req.query;

		const formToSign = await knex(signableFormsAssignmentsDB)
			.select(
				'id as assignment_id',
				'status_id',
				'latest_form_url as url',
				'assigned_by',
				'assigned_to'
			)
			.where({
				// primary signer has user_id == assigned_to, form status == 1 ('Requested')
				id: assignment_id,
				assigned_to: user_id,
				status_id: 1,
			})
			.orWhere({
				// cosigner has user_id == assigned_by, form status == 2 ('In Review')
				id: assignment_id,
				assigned_by: user_id,
				status_id: 2,
			});

		res.status(200).json({
			message: 'Form to sign retrieved successfully',
			color: 'success',
			data: formToSign[0],
		});
	} catch (e) {
		console.log('Get form to sign error: ', e);
		next(e);
	}
};

const recordSignedForm = async (req, res, next) => {
	/* Save record of the uploaded PDF file the moment it is submitted, including the S3 location, a hash of the file, and the signer type */
	try {
		const {
			assignment_id,
			assignment_status_id,
			assigned_by,
			assigned_to,
			form_url,
			submitted_by,
			submitted_on,
		} = req.body;

		if (!req.file) {
			throw error('Missing signed PDF file');
		}

		// create hash of the pdf file
		const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
		const signer_type = submitted_by == assigned_to ? 'primary' : 'cosigner';

		// create record of form
		const recordedForm = await knex(signableFormsHistoryDB).insert({
			assignment_id: assignment_id,
			assignment_status_id: parseInt(assignment_status_id),
			form_url: form_url,
			submitted_by: submitted_by,
			submitted_on: submitted_on,
			signer_type: signer_type,
			hash: hash,
		});

		// update the latest_form_url so that the frontend knows the most up-to-date file
		const updatedStatus = await knex(signableFormsAssignmentsDB)
			.update({
				status_id: 2, // still 'In Review' if any signing happened, primary or cosigner
				latest_form_url: form_url,
				cosigned_by: signer_type == 'cosigner' ? submitted_by : null, // update whether the latest_form_url has been cosigned
			})
			.where({ id: assignment_id });

		res.status(200).json({
			message: 'Form submitted successfully',
			color: 'success',
		});
	} catch (e) {
		console.log('Error submitting form: ', e);
		next(e);
	}
};

module.exports = {
	getUsersAssignedToForm,
	assignUsersToForm,
	getUserForms,
	getFormToSign,
	recordSignedForm,
	updateAssignedForm,
};
