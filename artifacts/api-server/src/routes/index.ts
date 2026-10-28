import { Router, type IRouter } from "express";
import healthRouter from "./health";
import botAdminRouter from "./bot-admin";

const router: IRouter = Router();

router.use(healthRouter);
// SEPARATE: bot admin routes — remove botAdminRouter import+use to roll back
router.use(botAdminRouter);

export default router;
