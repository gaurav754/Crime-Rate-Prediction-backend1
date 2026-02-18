import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  location: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  reputation: {
    score: {
      type: Number,
      default: 0
    },
    level: {
      type: String,
      enum: ['Newcomer', 'Contributor', 'Guardian', 'Protector', 'Hero'],
      default: 'Newcomer'
    },
    badges: [{
      name: String,
      earnedAt: {
        type: Date,
        default: Date.now
      }
    }],
    stats: {
      reportsSubmitted: {
        type: Number,
        default: 0
      },
      helpfulVotes: {
        type: Number,
        default: 0
      },
      verifiedReports: {
        type: Number,
        default: 0
      }
    }
  }
}, {
  timestamps: true
});

export default mongoose.model('User', userSchema);