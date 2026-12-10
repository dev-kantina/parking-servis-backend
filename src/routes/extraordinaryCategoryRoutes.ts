import { Router, IRouter } from 'express';
import { param, body } from 'express-validator';
import extraordinaryCategoryController from '../controllers/extraordinaryCategoryController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { Role } from '../../generated/prisma';

const router: IRouter = Router();

router.use(authenticate);

// GET /api/extraordinary-categories - Kategorije vanrednih naloga (radnik bira iz liste)
router.get('/', extraordinaryCategoryController.getAll.bind(extraordinaryCategoryController));

// POST /api/extraordinary-categories - Nova kategorija
router.post(
  '/',
  authorize(Role.ADMINISTRATOR, Role.TECHNICAL_SUPPORT),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Naziv mora imati između 2 i 100 karaktera'),
    validate,
  ],
  extraordinaryCategoryController.create.bind(extraordinaryCategoryController),
);

// PATCH /api/extraordinary-categories/:id - Izmjena naziva ili aktivnosti
router.patch(
  '/:id',
  authorize(Role.ADMINISTRATOR, Role.TECHNICAL_SUPPORT),
  [
    param('id').isUUID().withMessage('ID mora biti validan UUID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Naziv mora imati između 2 i 100 karaktera'),
    body('isActive').optional().isBoolean().withMessage('isActive mora biti true ili false'),
    validate,
  ],
  extraordinaryCategoryController.update.bind(extraordinaryCategoryController),
);

export default router;
