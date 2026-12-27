const express = require('express');
const adminController = require('../controllers/admin.controller');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/', adminController.getUsers);
router.get('/:id', adminController.getUserById);
router.post('/', adminController.createUser);
router.patch('/:id/verify', adminController.verifyUser);
router.patch('/:id/freeze', adminController.freezeUser);
router.patch('/:id/activate', adminController.activateUser);
router.delete('/:id', adminController.deleteUser);

module.exports = router;
