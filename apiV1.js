const express = require('express');
const router = express.Router();

const v1EquipmentRouter = require('./02_Routes/Equipment/v1EquipmentRouter');
const v1UsersRouter = require('./02_Routes/Users/v1UsersRouter');
const v1ProjectsRouter = require('./02_Routes/Projects/v1ProjectsRouter');
const v1MtrRouter = require('./02_Routes/MTRs/v1MtrRouter');
const v1HSERouter = require('./02_Routes/HSE/v1HSERouter');
const v1QualityRouter = require('./02_Routes/Quality/v1QualityRouter');
const v1QuotesRouter = require('./02_Routes/Quotes/v1QuotesRouter');
const v1CalendarRouter = require('./02_Routes/calendar/v1CalendarRouter');
const companyBranding = require('./02_Routes/CompanyBranding/companyBranding');
const v1PlasmaRunSheetsRouter = require('./02_Routes/PlasmaRunSheets/v1PlasmaRunSheetsRouter');
const v1PORouter = require('./02_Routes/po/v1PORouter');
const v1WorkordersRouter = require('./02_Routes/Workorders/v1WorkordersRouter');
const v1PlatesRouter = require('./02_Routes/Plates/v1PlatesRouter');
const v1ExamsRouter = require('./02_Routes/Exams/v1ExamsRouter');
const v1NCRRouter = require('./02_Routes/NCR/v1NCRRouter');
const v1SignableFormsRouter = require('./02_Routes/SignableForms/v1SignableFormsRouter');

router.use('/branding', companyBranding);

router.use('/equipment', v1EquipmentRouter);

router.use('/calendar', v1CalendarRouter);

router.use('/users', v1UsersRouter);

router.use('/projects', v1ProjectsRouter);
router.use('/po', v1PORouter);

router.use('/mtr', v1MtrRouter);
router.use('/ncr', v1NCRRouter);

router.use('/hse', v1HSERouter);

router.use('/quality', v1QualityRouter);

router.use('/quotes', v1QuotesRouter);

router.use('/plasmaRunSheets', v1PlasmaRunSheetsRouter);

router.use('/plates', v1PlatesRouter);

router.use('/workorders', v1WorkordersRouter);

router.use('/exams', v1ExamsRouter);

router.use('/signableForms', v1SignableFormsRouter);

module.exports = router;
