const mongoose = require("mongoose");

const Schema = mongoose.Schema;
mongoose.set("autoIndex", false);

const progressSchema = new Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "courses",
        required: true
    },
    completedLectures: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "lectures"
        }
    ],
    percentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
    }
});
progressSchema.index({ student: 1, course: 1 }, { unique: true, name: "uniq_progress_student_course" });


const userschema = new Schema({
    email: { type: String, unique: true, required: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true },
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    role: {
        type: String,
        enum: ["student", "educator", "admin"],
        default: "student"
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const channelSchema = new Schema({
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: String,
    logo: String,
    banner: String,
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});
channelSchema.index({ owner: 1 }, { unique: true, name: "uniq_channel_owner" });

channelSchema.pre("save", function () {
    if (!this.slug && this.name) {
        this.slug = this.name
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "-");
    }
});

const courseschema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    image: String,
    channel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "channels",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ["draft", "review", "published"],
        default: "draft"
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

const purchaseschema = new Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "courses",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const lectureschema = new Schema({
    title: { type: String, required: true },

    description: { type: String },

    status: {
        type: String,
        enum: ["draft", "review", "published"],
        default: "draft",
    },

    module: {
        type: String,
        required: true
    },

    order: {
        type: Number,
        default: 1,
        min: 1,
    },

    duration: {
        type: String // "12:45"
    },

    video: {
         url: {
            type: String,
            required: true
        },
        public_id: {
            type: String,
             required: false
        }
    },

    thumbnail: {
         url: {
            type: String,
            
        },
        public_id: {
            type: String,
            
        }
    },

    materials: [{
        title: {
            type: String,
            
        },
        url: {
            type: String,
            
        },
        public_id: {
            type: String,
            
        }
    }],

    practiceSheet: {
        title: {
            type: String,
            
        },
        url: {
            type: String,
           
        },
        public_id: {
            type: String,
           
        }
    },

    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "courses",
        required: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

const progressmodel = mongoose.model("progress", progressSchema);
const lecturemodel = mongoose.model("lectures", lectureschema);
const usermodel = mongoose.model("users", userschema);
const channelmodel = mongoose.model("channels", channelSchema);
const coursemodel = mongoose.model("courses", courseschema);
purchaseschema.index({ student: 1, course: 1 }, { unique: true, name: "uniq_purchase_student_course" });
const purchasemodel = mongoose.model("purchases", purchaseschema);

module.exports = {
    usermodel,
    channelmodel,
    coursemodel,
    purchasemodel,
    lecturemodel,
    progressmodel
};