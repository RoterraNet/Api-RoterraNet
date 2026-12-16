const express = require('express');
const router = express.Router();
const authorize = require('../Authorization/authorization');

const multer = require('multer');

const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 10 * 1024 * 1024,
	},
});

const signableFormsController = require('./signableFormsController');
const assignedFormsController = require('./assignedFormsController');

router.put('', authorize({}), signableFormsController.deleteSignableForm);
router.post('', authorize({}), signableFormsController.addSignableForm);
router.get('', authorize({}), signableFormsController.getSignableForms);

router.get('/assigned', authorize({}), assignedFormsController.getUserForms);
router.post('/assigned', authorize({}), assignedFormsController.assignUsersToForm);
router.put('/assigned', authorize({}), assignedFormsController.updateAssignedForm);

router.get('/assigned/formToSign', authorize({}), assignedFormsController.getFormToSign);
router.post(
	'/assigned/formToSign',
	authorize({}),
	upload.single('file_data'), // requests will include file data and go through multer
	assignedFormsController.recordSignedForm
);

router.get('/assigned/users', authorize({}), assignedFormsController.getUsersAssignedToForm);

module.exports = router;
