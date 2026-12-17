require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- MIDDLEWARE ----------

// CORS კონფიგურაცია React-ისთვის
app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());
app.use(express.static("public"));

// ---------- სქემები და მოდელები ----------

const options = { versionKey: false };
const text = { type: String, required: true, trim: true };

const User = mongoose.model("User", new mongoose.Schema({
    name: text,
    age: { type: Number, required: true, min: 0 },
    city: text,
    profession: text,
}, options));

const Project = mongoose.model("Project", new mongoose.Schema({
    title: text,
    tech: {
        type: [String],
        required: true,
        default: undefined
    },
}, options));

const Contact = mongoose.model("Contact", new mongoose.Schema({
    email: text,
    github: text,
}, options));

// ---------- საერთო CRUD ----------

function createCrud(path, Model) {

    const fields = Object.keys(Model.schema.paths)
        .filter((f) => f !== "_id");

    const pick = (body = {}) =>
        Object.fromEntries(
            fields
                .filter((f) => body[f] !== undefined)
                .map((f) => [f, body[f]])
        );

    const notFound = (res) =>
        res.status(404).json({
            message: "ჩანაწერი ვერ მოიძებნა"
        });

    // READ: ყველა ჩანაწერი
    app.get(path, async (req, res, next) => {
        try {
            const items = await Model.find();
            res.json(items);
        } catch (err) {
            next(err);
        }
    });

    // READ: ერთი ჩანაწერი ID-ით
    app.get(`${path}/:id`, async (req, res, next) => {
        try {
            const item = await Model.findById(req.params.id);

            if (!item) return notFound(res);

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    // CREATE
    app.post(path, async (req, res, next) => {
        try {
            const item = await Model.create(pick(req.body));
            res.status(201).json(item);
        } catch (err) {
            next(err);
        }
    });

    // UPDATE: PUT
    app.put(`${path}/:id`, async (req, res, next) => {
        try {
            const item = await Model.findById(req.params.id);

            if (!item) return notFound(res);

            item.overwrite(pick(req.body));
            await item.save();

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    // UPDATE: PATCH
    app.patch(`${path}/:id`, async (req, res, next) => {
        try {
            const item = await Model.findById(req.params.id);

            if (!item) return notFound(res);

            item.set(pick(req.body));
            await item.save();

            res.json(item);
        } catch (err) {
            next(err);
        }
    });

    // DELETE
    app.delete(`${path}/:id`, async (req, res, next) => {
        try {
            const deleted = await Model.findByIdAndDelete(req.params.id);

            if (!deleted) return notFound(res);

            res.json({
                message: "წაიშალა",
                deleted
            });
        } catch (err) {
            next(err);
        }
    });
}

// ---------- ROUTES ----------

createCrud("/user", User);
createCrud("/projects", Project);
createCrud("/contact", Contact);

// არარსებული მისამართი
app.use((req, res) => {
    res.status(404).json({
        message: "გვერდი ვერ მოიძებნა"
    });
});

// ---------- შეცდომების დამუშავება ----------

app.use((err, req, res, next) => {

    if (err.name === "CastError") {
        return res.status(400).json({
            message: "id-ის ფორმატი არასწორია"
        });
    }

    if (err.name === "ValidationError") {
        return res.status(400).json({
            message: "მონაცემები არასწორია",
            details: err.message
        });
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "JSON არასწორია"
        });
    }

    console.error(err);

    res.status(500).json({
        message: "სერვერის შეცდომა"
    });
});

// ---------- DATABASE CONNECTION ----------

async function start() {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB დაკავშირებულია");

    app.listen(PORT, () => {
        console.log(`სერვერი გაშვებულია: http://localhost:${PORT}`);
    });
}

start().catch((err) => {
    console.error("ბაზასთან დაკავშირება ვერ მოხერხდა:", err.message);
    process.exit(1);
});
