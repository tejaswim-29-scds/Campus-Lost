
const express = require("express");
const mongoose = require("mongoose");
const Item = require("../models/item");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// HELPER 1: Normalize item type
const normalizeType = (value) => {
    if (typeof value !== "string") return "";

    const type = value.trim().toLowerCase();

    if (type === "lost") return "Lost";
    if (type === "found") return "Found";

    return value.trim();
};

// HELPER 2: Get item fields
const getItemFields = (body) => {
    return {
        title: String(body.title || body.itemName || "").trim(),
        type: normalizeType(body.type || body.listingType),
        category: body.category,
        description: body.description,
        location: body.location,
        date: body.date,
        image: body.image || ""
    };
};

// HELPER 3: Check owner or admin
const isOwnerOrAdmin = (item, user) => {
    return (
        (item.reportedBy &&
            item.reportedBy.toString() === user.id) ||
        user.role === "admin"
    );
};

// 1. GET ALL ITEMS
router.get("/", async (req, res) => {
    try {
        const items = await Item.find()
            .populate("reportedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch items",
            error: error.message
        });
    }
});

// 2. ADD A LOST OR FOUND ITEM
router.post("/", protect, async (req, res) => {
    try {
        const {
            title,
            type,
            category,
            description,
            location,
            date,
            image
        } = getItemFields(req.body);

        if (!title || !type || !category ||
            !description || !location || !date) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }

        if (!["Lost", "Found"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Type must be Lost or Found"
            });
        }

        const item = await Item.create({
            title,
            type,
            category,
            description,
            location,
            date,
            image,
            reportedBy: req.user.id
        });

        res.status(201).json({
            success: true,
            message: "Item reported successfully",
            item
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to add item",
            error: error.message
        });
    }
});

// 3. SEARCH ITEMS
router.get("/search", async (req, res) => {
    try {
        const { keyword, category } = req.query;

        const type = normalizeType(
            req.query.type || req.query.listingType
        );

        const filter = {};

        if (keyword) {
            filter.title = {
                $regex: keyword.replace(
                    /[.*+?^${}()|[\]\\]/g,
                    "\\$&"
                ),
                $options: "i"
            };
        }

        if (category) {
            filter.category = category;
        }

        if (type) {
            if (!["Lost", "Found"].includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: "Type must be Lost or Found"
                });
            }

            filter.type = type;
        }

        const items = await Item.find(filter)
            .populate("reportedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Search failed",
            error: error.message
        });
    }
});

// 4. GET MY ITEMS
router.get("/my-items", protect, async (req, res) => {
    try {
        const items = await Item.find({
            reportedBy: req.user.id
        })
            .populate("reportedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch your items",
            error: error.message
        });
    }
});

// 5. GET ONE ITEM BY ID
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(req.params.id)
            .populate("reportedBy", "name email");

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        res.status(200).json({
            success: true,
            item
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch item",
            error: error.message
        });
    }
});

// 6. UPDATE ITEM
router.put("/:id", protect, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (!isOwnerOrAdmin(item, req.user)) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to update this item"
            });
        }

        const updates = {};

        if (req.body.title !== undefined ||
            req.body.itemName !== undefined) {
            updates.title = String(
                req.body.title !== undefined
                    ? req.body.title
                    : req.body.itemName
            ).trim();
        }

        if (req.body.type !== undefined ||
            req.body.listingType !== undefined) {
            updates.type = normalizeType(
                req.body.type !== undefined
                    ? req.body.type
                    : req.body.listingType
            );
        }

        const allowedFields = [
            "category",
            "description",
            "location",
            "date",
            "image"
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (updates.title !== undefined && !updates.title) {
            return res.status(400).json({
                success: false,
                message: "Item title cannot be empty"
            });
        }

        if (updates.type !== undefined &&
            !["Lost", "Found"].includes(updates.type)) {
            return res.status(400).json({
                success: false,
                message: "Type must be Lost or Found"
            });
        }

        Object.assign(item, updates);
        await item.save();

        res.status(200).json({
            success: true,
            message: "Item updated successfully",
            item
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to update item",
            error: error.message
        });
    }
});

// 7. DELETE ITEM
router.delete("/:id", protect, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (!isOwnerOrAdmin(item, req.user)) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to delete this item"
            });
        }

        await item.deleteOne();

        res.status(200).json({
            success: true,
            message: "Item deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete item",
            error: error.message
        });
    }
});

// EXPORT ROUTER
module.exports = router;
