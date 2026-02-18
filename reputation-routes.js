import express from 'express';
import User from './User-model.js';
import Report from './Report-model.js';
import { authMiddleware } from './auth-middleware.js';

const router = express.Router();

// Vote on a report
router.post('/vote/:reportId', authMiddleware, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { voteType } = req.body; // 'helpful' or 'unhelpful'
    const userId = req.user.userId;

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Remove previous vote if exists
    report.votes.helpful = report.votes.helpful.filter(id => !id.equals(userId));
    report.votes.unhelpful = report.votes.unhelpful.filter(id => !id.equals(userId));

    // Add new vote
    if (voteType === 'helpful') {
      report.votes.helpful.push(userId);
    } else if (voteType === 'unhelpful') {
      report.votes.unhelpful.push(userId);
    }

    await report.save();

    // Update reporter's reputation
    await updateUserReputation(report.userId);

    res.json({ message: 'Vote recorded successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user reputation
router.get('/user/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('name reputation');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find()
      .select('name reputation')
      .sort({ 'reputation.score': -1 })
      .limit(10);
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user reputation (internal function)
async function updateUserReputation(userId) {
  try {
    const user = await User.findById(userId);
    const reports = await Report.find({ userId });

    let totalHelpfulVotes = 0;
    let verifiedReports = 0;

    reports.forEach(report => {
      totalHelpfulVotes += report.votes.helpful.length;
      if (report.isVerified) verifiedReports++;
    });

    // Calculate reputation score
    const reportsScore = reports.length * 10;
    const helpfulScore = totalHelpfulVotes * 5;
    const verifiedScore = verifiedReports * 20;
    const totalScore = reportsScore + helpfulScore + verifiedScore;

    // Determine level
    let level = 'Newcomer';
    if (totalScore >= 500) level = 'Hero';
    else if (totalScore >= 200) level = 'Protector';
    else if (totalScore >= 100) level = 'Guardian';
    else if (totalScore >= 50) level = 'Contributor';

    // Award badges
    const badges = [];
    if (reports.length >= 5) badges.push({ name: 'Reporter' });
    if (totalHelpfulVotes >= 20) badges.push({ name: 'Helpful' });
    if (verifiedReports >= 3) badges.push({ name: 'Verified' });

    user.reputation = {
      score: totalScore,
      level,
      badges,
      stats: {
        reportsSubmitted: reports.length,
        helpfulVotes: totalHelpfulVotes,
        verifiedReports
      }
    };

    await user.save();
  } catch (error) {
    console.error('Error updating reputation:', error);
  }
}

export default router;