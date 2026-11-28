
const express = require("express");

const Claim = require("../models/claim");
const Item = require("../models/item");

const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();


// 1. SUBMIT A CLAIM
router.post("/", protect, async (req, res) => {
    try {
        const { itemId, claimDescription } = req.body;

        // Validate required fields
        if (!itemId || !claimDescription || !claimDescription.trim()) {
            return res.status(400).json({
                success: false,
                message: "Item ID and claim description are required"
            });
        }

        // Find item
        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        // Only Found items can be claimed
        if (item.type !== "Found") {
            return res.status(400).json({
                success: false,
                message: "Only found items can be claimed"
            });
        }

        // Check item availability
        if (item.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "This item is not available for claims"
            });
        }

        // Prevent claiming own item
        if (item.reportedBy.toString() === req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You cannot claim your own item"
            });
        }

        // Check duplicate pending claims
        const existingClaim = await Claim.findOne({
            item: itemId,
            claimant: req.user.id,
            status: "pending"
        });

        if (existingClaim) {
            return res.status(409).json({
                success: false,
                message: "You already submitted a claim"
            });
        }

        // Create claim
        const claim = await Claim.create({
            item: itemId,
            claimant: req.user.id,
            claimDescription: claimDescription.trim()
        });

        res.status(201).json({
            success: true,
            message: "Claim submitted successfully",
            claim
        });

    } catch (error) {
        console.error("Submit Claim Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to submit claim",
            error: error.message
        });
    }
});


// 2. VIEW ALL CLAIMS (ADMIN ONLY)
router.get("/", protect, adminOnly, async (req, res) => {
    try {
        const claims = await Claim.find()
            .populate("item")
            .populate("claimant", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("Fetch Claims Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch claims"
        });
    }
});


// 3. VIEW MY CLAIMS (LOGGED-IN USER)
router.get("/my-claims", protect, async (req, res) => {
    try {
        const claims = await Claim.find({
            claimant: req.user.id
        })
            .populate("item")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("My Claims Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch your claims"
        });
    }
});


// 4. APPROVE OR REJECT CLAIM (ADMIN ONLY)
router.put("/:id", protect, adminOnly, async (req, res) => {
    try {
        const { status } = req.body;

        // Validate status
        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be approved or rejected"
            });
        }

        // Find claim
        const claim = await Claim.findById(req.params.id);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        // Check claim status
        if (claim.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This claim has already been reviewed"
            });
        }

        // Find associated item
        const item = await Item.findById(claim.item);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Associated item not found"
            });
        }

        // Check item availability before approval
        if (status === "approved" && item.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "This item is no longer available"
            });
        }

        // Update claim status
        claim.status = status;
        await claim.save();

        // If approved, update item status
        if (status === "approved") {
            item.status = "Claimed";
            await item.save();

            // Reject other pending claims for this item
            await Claim.updateMany(
                {
                    item: item._id,
                    _id: { $ne: claim._id },
                    status: "pending"
                },
                {
                    $set: { status: "rejected" }
                }
            );
        }

        res.status(200).json({
            success: true,
            message: `Claim ${status} successfully`,
            claim
        });

    } catch (error) {
        console.error("Update Claim Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update claim",
            error: error.message
        });
    }
});


module.exports = router;
