const { Router } = require("express");
const ChannelRouter = Router();
const ChannelsListRouter = Router();
const { channelmodel, coursemodel } = require("../db");
const { authMiddleware, roleMiddleware } = require("../middleware/auth");
const {uploadToCloudinary}=require("../utils/cloudinaryUpload")
const { uploadChannelImages } =require ("../middleware/upload.js");
const { cleanupTemporaryUploads } = require("../utils/tempUploads");
const { deleteCloudinaryAssets } = require("../utils/deleteCloudinaryAssets");

function slugify(text) {
    return text
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "channel";
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureUniqueSlug(baseSlug) {
    let slug = baseSlug;
    let counter = 1;
    while (await channelmodel.findOne({ slug })) {
        slug = `${baseSlug}-${counter}`;
        counter++;
    }
    return slug;
}




// post /channel - create the channel
ChannelRouter.post(
  "/",
  authMiddleware,
  roleMiddleware("educator"),
  uploadChannelImages, // 👈 multer middleware
  async (req, res) => {
    let logoAsset;
    let bannerAsset;
    try {
      // 🔒 Check if channel already exists
      const existing = await channelmodel.findOne({ owner: req.user.id });
      if (existing) {
        await cleanupTemporaryUploads(req.files || {});
        return res.status(400).json({
          message: "You already have a channel. Only one channel per educator is allowed."
        });
      }

      // 🧾 Extract body
      const { name, description, slug: bodySlug } = req.body;

      // ✅ Validation
      if (!name || typeof name !== "string" || !name.trim() || name.trim().length > 100) {
        await cleanupTemporaryUploads(req.files || {});
        return res.status(400).json({ message: "Channel name is required" });
      }
      if (description !== undefined && (typeof description !== "string" || description.length > 20000)) {
        await cleanupTemporaryUploads(req.files || {});
        return res.status(400).json({ message: "Channel description is invalid" });
      }

      // 🔗 Slug logic (unchanged)
      const baseSlug =
        bodySlug && typeof bodySlug === "string" && bodySlug.trim()
          ? slugify(bodySlug)
          : slugify(name);

      const slug = await ensureUniqueSlug(baseSlug);

      let logo;
      let banner;
      // ☁️ Upload logo (if provided)
      if (req.files?.logo && req.files.logo[0]) {
        logoAsset = await uploadToCloudinary(req.files.logo[0], "channels/logo");
        logo = logoAsset.url;
      }

      // ☁️ Upload banner (if provided)
      if (req.files?.banner && req.files.banner[0]) {
        bannerAsset = await uploadToCloudinary(req.files.banner[0], "channels/banner");
        banner = bannerAsset.url;
      }

      // 💾 Create channel
      let channel;
      try {
        channel = await channelmodel.create({
          name: name.trim(),
          slug,
          description:
            description != null ? String(description).trim() : undefined,
          logo,
          banner,
          owner: req.user.id
        });
      } catch (error) {
        if (error.code === 11000) {
          await Promise.all([
            deleteCloudinaryAssets({ thumbnail: logoAsset }),
            deleteCloudinaryAssets({ thumbnail: bannerAsset }),
          ]);
          return res.status(409).json({
            message: "This educator already has a channel or the channel slug is taken"
          });
        }
        throw error;
      }

      // 📤 Response
      res.status(201).json({
        message: "Channel created successfully",
        channel: {
          _id: channel._id,
          name: channel.name,
          slug: channel.slug,
          description: channel.description,
          logo: channel.logo,
          banner: channel.banner,
          owner: channel.owner,
          createdAt: channel.createdAt
        }
      });

    } catch (err) {
      await Promise.all([
        deleteCloudinaryAssets({ thumbnail: logoAsset }),
        deleteCloudinaryAssets({ thumbnail: bannerAsset }),
        cleanupTemporaryUploads(req.files || {}),
      ]);
      console.error("Create Channel Error:", err);

      res.status(500).json({
        message: "Failed to create channel"
      });
    }
  }
);

// GET /channel/me – logged-in educator's channel
ChannelRouter.get(
    "/me",
    authMiddleware,
    roleMiddleware("educator"),
    async (req, res) => {
        try {
            const channel = await channelmodel.findOne({ owner: req.user.id }).lean();
            if (!channel) {
                return res.status(404).json({
                    message: "You do not have a channel yet. Create one first."
                });
            }
            res.json({ channel });
        } catch (err) {
            console.error("Fetch educator channel failed", err);
            res.status(500).json({
                message: "Failed to fetch channel"
            });
        }
    }
);

// GET /channel/:slug/courses – courses of that channel (before :slug so it matches first)
ChannelRouter.get(
    "/:slug/courses",
    async (req, res) => {
        try {
            const slug = req.params.slug.trim().toLowerCase();
            const channel = await channelmodel.findOne({ slug })
                .select("name slug description logo banner createdAt")
                .lean();
            if (!channel) {
                return res.status(404).json({ message: "Channel not found" });
            }
            const courses = await coursemodel
                .find({ channel: channel._id,status: "published"  })
                .select("title description price image channel createdAt status updatedAt")
                .lean();
            res.json({ courses });
        } catch (err) {
            console.error("Fetch channel courses failed", err);
            res.status(500).json({
                message: "Failed to fetch courses"
            });
        }
    }
);

// GET /channel/:slug – channel by slug with courses (manual query, no populate)
ChannelRouter.get(
    "/:slug",
    async (req, res) => {
        try {
            const slug = req.params.slug.trim().toLowerCase();
            const channel = await channelmodel.findOne({ slug })
                .select("name slug description logo banner createdAt")
                .lean();
            if (!channel) {
                return res.status(404).json({ message: "Channel not found" });
            }
            const courses = await coursemodel
                .find({ channel: channel._id ,status: "published" })
                .select("title description price image channel createdAt status updatedAt")
                .lean();
            res.json({
                channel: {
                    ...channel,
                    courses
                }
            });
        } catch (err) {
            console.error("Fetch channel failed", err);
            res.status(500).json({
                message: "Failed to fetch channel"
            });
        }
    }
);

// GET /channels – list & search channels (mounted at /channels)
ChannelsListRouter.get(
    "/",
    async (req, res) => {
        try {
            const channels = await channelmodel.find({})
                .select("name slug description logo banner createdAt")
                .lean();
            res.json({ channels });
        } catch (err) {
            console.error("Fetch channels failed", err);
            res.status(500).json({
                message: "Failed to fetch channels"
            });
        }
    }
);

// GET /channels/search?q= – search channels by name (public)
ChannelsListRouter.get("/search", async (req, res) => {
    try {
        const { q } = req.query;

        if (typeof q !== "string" || !q.trim()) {
            return res.json({ channels: [] });
        }
        if (q.length > 80) {
            return res.status(400).json({ message: "Search query is too long" });
        }

        const channels = await channelmodel.find({
            name: { $regex: escapeRegex(q.trim()), $options: "i" }
        }).select("name slug description logo").limit(20);

        res.json({ channels });

    } catch (error) {
        res.status(500).json({
            message: "Error searching channels"
        });
    }
});
module.exports = {
    ChannelRouter,
    ChannelsListRouter
};
