import express from "express";
import { auth, optionalAuth } from "../../middleware/auth.js";
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from "../controllers/wishlistController.js";

const router = express.Router();

router.post("/create", optionalAuth, addToWishlist);
router.get("/", optionalAuth, getWishlist);
router.delete("/:productId", optionalAuth, removeFromWishlist);

export default router;
