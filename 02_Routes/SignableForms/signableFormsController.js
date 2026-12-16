const express = require('express');
const knex = require('../../01_Database/connection');
const { signableFormsDB } = require('../../01_Database/database');

const getSignableForms = async (req, res, next) => {
	/* Get list of all forms, or a single form if form_id is queries */
	try {
		const { form_id } = req.query;

		let formsList;

		if (form_id) {
			formsList = await knex(signableFormsDB)
				.select('*')
				.whereNull('deleted_by')
				.where({ id: form_id });
		} else {
			formsList = await knex(signableFormsDB)
				.select('*')
				.whereNull('deleted_by')
				.orderBy('file_name', 'asc');
		}

		res.status(200).json({
			message: 'Form(s) retrieved successfully',
			color: 'success',
			data: formsList,
		});
	} catch (e) {
		console.log('Get forms error: ', e);
		next(e);
	}
};

const addSignableForm = async (req, res, next) => {
	/* Record S3 location of uploaded form */
	try {
		const addedForm = await knex(signableFormsDB).insert(req.body);

		res.status(200).json({ message: 'Form successfully uploaded', color: 'success' });
	} catch (e) {
		console.log('Add form error: ', e);
		next(e);
	}
};

const deleteSignableForm = async (req, res, next) => {
	/* Set form to deleted */
	try {
		const { deleted_by, deleted_on } = req.body;
		await knex(signableFormsDB)
			.update({ deleted_by: deleted_by, deleted_on: deleted_on })
			.where({ id: req.body.id });
		res.status(200).json({ message: 'Form successfully deleted', color: 'success' });
	} catch (e) {
		console.log('Delete form error: ', e);
		next(e);
	}
};

module.exports = {
	getSignableForms,
	addSignableForm,
	deleteSignableForm,
};
