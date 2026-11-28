const express = require("express");
const mongoose = require("mongoose");

const Item = require("../models/Item");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
const itemTypes = ["Lost", "Found"];
const itemStatuses = ["Available", "Claimed", "Returned"];
const editableFields = ["title", "type", "category", "description", "location", "date"];

const validItemDetails = (details) =>
    details.title &&
    details.category &&
    details.description &&
    details.location &&
    details.date &&
    itemTypes.includes(details.type) &&
    !Number.isNaN(Date.parse(details.date));

router.get("/", async (req, res) => {
    try {
        const items = await Item.find().sort({ createdAt: -1 });
        res.json({ success: true, count: items.length, items });
    } catch (error) {
        console.error("Fetch Items Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to fetch items" });
    }
});

router.get("/my-items", protect, async (req, res) => {
    try {
        const items = await Item.find({ reportedBy: req.user.id }).sort({ createdAt: -1 });
        res.json({ success: true, count: items.length, items });
    } catch (error) {
        console.error("Fetch My Items Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to fetch your items" });
    }
});

router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid item ID" });
    }

    try {
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ success: false, message: "Item not found" });
        }
        res.json({ success: true, item });
    } catch (error) {
        console.error("Fetch Item Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to fetch item" });
    }
});

router.post("/", protect, async (req, res) => {
    const details = {
        title: typeof req.body.title === "string" ? req.body.title.trim() : "",
        type: req.body.type,
        category: typeof req.body.category === "string" ? req.body.category.trim() : "",
        description: typeof req.body.description === "string" ? req.body.description.trim() : "",
        location: typeof req.body.location === "string" ? req.body.location.trim() : "",
        date: req.body.date
    };

    if (!validItemDetails(details)) {
        return res.status(400).json({
            success: false,
            message: "Valid title, type, category, description, location and date are required"
        });
    }

    try {
        const item = await Item.create({ ...details, reportedBy: req.user.id });
        res.status(201).json({ success: true, message: "Item reported successfully", item });
    } catch (error) {
        console.error("Create Item Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to report item" });
    }
});

router.put("/:id", protect, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid item ID" });
    }

    try {
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ success: false, message: "Item not found" });
        }
        if (item.reportedBy.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ success: false, message: "You cannot update this item" });
        }

        const updates = {};
        editableFields.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        if (updates.title !== undefined) updates.title = String(updates.title).trim();
        if (updates.category !== undefined) updates.category = String(updates.category).trim();
        if (updates.description !== undefined) updates.description = String(updates.description).trim();
        if (updates.location !== undefined) updates.location = String(updates.location).trim();

        if (updates.type !== undefined && !itemTypes.includes(updates.type)) {
            return res.status(400).json({ success: false, message: "Type must be Lost or Found" });
        }
        if (updates.date !== undefined && Number.isNaN(Date.parse(updates.date))) {
            return res.status(400).json({ success: false, message: "A valid date is required" });
        }
        if (req.body.status !== undefined) {
            if (req.user.role !== "admin") {
                return res.status(403).json({ success: false, message: "Admin access required to change item status" });
            }
            if (!itemStatuses.includes(req.body.status)) {
                return res.status(400).json({ success: false, message: "Invalid item status" });
            }
            updates.status = req.body.status;
        }

        Object.assign(item, updates);
        await item.save();
        res.json({ success: true, message: "Item updated successfully", item });
    } catch (error) {
        console.error("Update Item Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to update item" });
    }
});

router.delete("/:id", protect, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid item ID" });
    }

    try {
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ success: false, message: "Item not found" });
        }
        if (item.reportedBy.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ success: false, message: "You cannot delete this item" });
        }

        await item.deleteOne();
        res.json({ success: true, message: "Item deleted successfully" });
    } catch (error) {
        console.error("Delete Item Error:", error.message);
        res.status(500).json({ success: false, message: "Failed to delete item" });
    }
});

module.exports = router;