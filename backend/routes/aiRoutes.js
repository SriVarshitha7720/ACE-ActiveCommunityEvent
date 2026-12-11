const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const Event = require('../models/Event');
const Club = require('../models/Club');
const Notification = require('../models/Notification');
const User = require('../models/User');

let GoogleGenAI;
try {
  GoogleGenAI = require('@google/genai').GoogleGenAI;
} catch (e) {
  GoogleGenAI = null;
}

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key' || !GoogleGenAI) {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey });
  } catch (err) {
    return null;
  }
};

// Fallback campus intelligent assistant engine
const getLocalSmartResponse = (prompt, events, clubs, notifications, user) => {
  const q = prompt.toLowerCase();

  // 1. Summarization requests
  if (q.includes('summarize') || q.includes('summary')) {
    const matchingEvent = events.find(e => q.includes(e.title.toLowerCase()) || e.title.toLowerCase().split(' ').some(word => word.length > 3 && q.includes(word)));
    if (matchingEvent) {
      return `📌 **${matchingEvent.title} Summary**:\nScheduled for ${new Date(matchingEvent.date).toLocaleDateString()} at ${matchingEvent.location}. Category: ${matchingEvent.category || 'General'}. Eligibility: ${matchingEvent.eligibility?.allowedDepartments?.join(', ') || matchingEvent.eligibility?.department || 'Open to all'} (Min CGPA: ${matchingEvent.eligibility?.minCGPA || 'None'}). ${matchingEvent.isPaid ? 'Fee: ₹' + matchingEvent.price : 'Free registration'}.\n\nHighlights: ${matchingEvent.description}`;
    }
    return `Here is a summary of campus activities:\nThere are ${events.length} active events and ${clubs.length} registered clubs. Recent high-priority events include ${events.slice(0, 2).map(e => e.title).join(' and ')}. Check the Events and Clubs tabs for one-click registration.`;
  }

  // 2. Events questions
  if (q.includes('event') || q.includes('happening') || q.includes('hackathon') || q.includes('workshop') || q.includes('this week') || q.includes('tomorrow') || q.includes('upcoming')) {
    if (events.length === 0) {
      return 'There are currently no upcoming events scheduled on the portal. Please check back soon or consult the administration.';
    }
    const list = events.slice(0, 4).map(e => {
      const dateStr = new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const deptStr = e.eligibility?.allowedDepartments?.join('/') || e.eligibility?.department || 'All';
      return `• **${e.title}** (${e.category || 'General'})\n  📅 Date: ${dateStr} | 📍 Location: ${e.location}\n  🎯 Eligibility: Dept: ${deptStr}, Min CGPA: ${e.eligibility?.minCGPA || 'None'}\n  🎟️ Slots: ${e.registeredUsers?.length || 0}/${e.maxSlots || 100} filled | ${e.isPaid ? '₹' + e.price : 'Free'}`;
    }).join('\n\n');

    return `📅 **Upcoming Events on Campus:**\n\n${list}\n\n👉 You can open any event in the ACE Events tab to view details and generate your entry QR ticket!`;
  }

  // 3. Clubs questions
  if (q.includes('club') || q.includes('recommend') || q.includes('join') || q.includes('technical') || q.includes('cultural') || q.includes('sports')) {
    if (clubs.length === 0) {
      return 'No clubs have been registered yet. Admins can register new student clubs via the Admin Dashboard.';
    }
    const userDept = user?.department || 'Engineering';
    const list = clubs.map(c => `• **${c.name}** [${c.category || 'Technical'}]\n  ${c.description}\n  👥 ${c.members?.length || 0} Members | Available slots: ${c.availableSlots?.length || 0}`).join('\n\n');

    return `🛡️ **Clubs Available for ${userDept} Students:**\n\n${list}\n\n👉 Go to the **Clubs** tab in ACE to join, reserve your weekly activity slot, and enter the official club group chat!`;
  }

  // 4. Exams & Timetable questions
  if (q.includes('exam') || q.includes('timetable') || q.includes('hall ticket') || q.includes('result') || q.includes('test')) {
    const examNotes = notifications.filter(n => n.type === 'exam');
    if (examNotes.length > 0) {
      return `📚 **Exam & Academic Updates:**\n\n` + examNotes.map(n => `• **${n.title}**: ${n.message}`).join('\n\n') + '\n\nMake sure your semester fee dues are cleared to download your official Hall Ticket.';
    }
    return '📚 **Exam Information Center:**\nUpcoming semester exams and mid-term assessments are coordinated through your department office. Check the **Notifications** tab for official timetable circulars, hall ticket verification schedules, and exam room allocations.';
  }

  // 5. Resource requests & complaints
  if (q.includes('seminar hall') || q.includes('projector') || q.includes('lab') || q.includes('resource') || q.includes('complaint')) {
    return '📝 **Campus Resource Requests:**\nYou can submit official requests for:\n• Seminar Hall Bookings\n• Projector & Audio-Visual Equipment\n• Extended Lab Access\n• Technical Support & Campus Complaints\n\nNavigate to **Resource Requests** under Quick Actions on your Home Dashboard to submit a request directly to the administration.';
  }

  // 6. Placement & Career
  if (q.includes('placement') || q.includes('interview') || q.includes('internship') || q.includes('job') || q.includes('resume')) {
    return '💼 **Placement & Career Guidance:**\nThe college placement cell posts drive notices and eligibility requirements on ACE. To maximize eligibility for top tech and core recruitments:\n1. Maintain a CGPA above 7.5\n2. Participate in hackathons and club projects listed in the Events tab\n3. Attend pre-placement training sessions announced in Notifications.';
  }

  // General default fallback
  return `Hello! I am your **ACE Campus AI Assistant** 🎓.\n\nHere are some things you can ask me:\n• *"What events are happening this week?"*\n• *"Which clubs are available for ${user?.department || 'my'} department?"*\n• *"Summarize the upcoming hackathon."*\n• *"How do I request seminar hall or projector equipment?"*\n• *"Show me the latest exam and placement updates."*`;
};

// AI Chatbot Endpoint (with Context-Augmented Generation & Smart Fallback)
router.post('/chat', protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ message: 'Prompt is required' });
  }

  try {
    // 1. Retrieve real campus context from DB
    const upcomingEvents = await Event.find({ date: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } })
      .limit(6)
      .select('title description date location category eligibility isPaid price maxSlots registeredUsers');

    const clubs = await Club.find().limit(6).select('name description category members availableSlots');
    const recentNotifications = await Notification.find().sort({ createdAt: -1 }).limit(5).select('title message type priority');
    const user = await User.findById(req.user._id).select('name department year rollNumber cgpa');

    // 2. Try Gemini API with injected RAG context
    const ai = getGeminiClient();
    if (ai) {
      try {
        const eventsContext = upcomingEvents.map(e => 
          `- Title: "${e.title}", Category: ${e.category}, Date: ${new Date(e.date).toDateString()}, Venue: ${e.location}, Dept: ${e.eligibility?.allowedDepartments?.join(',') || e.eligibility?.department || 'All'}, Min CGPA: ${e.eligibility?.minCGPA || 0}, Paid: ${e.isPaid ? '₹' + e.price : 'Free'}`
        ).join('\n');

        const clubsContext = clubs.map(c => `- Club: "${c.name}" (${c.category}): ${c.description}`).join('\n');
        const notifContext = recentNotifications.map(n => `- [${n.type.toUpperCase()}] ${n.title}: ${n.message}`).join('\n');

        const systemInstructions = `You are ACE Assistant, the intelligent AI companion for the ACE (Active Community Events) college platform.
User Info: Name: ${user.name}, Department: ${user.department || 'General'}, Year: ${user.year || 1}, CGPA: ${user.cgpa || 8.0}.

Current College Database Context:
=== UPCOMING EVENTS ===
${eventsContext || 'No events scheduled right now.'}

=== CLUBS ===
${clubsContext || 'No clubs registered.'}

=== ANNOUNCEMENTS & NOTIFICATIONS ===
${notifContext || 'No recent notifications.'}

Guidelines:
- Answer students helpfully, accurately, and politely based on the real campus data above.
- Mention eligibility criteria (Department, Year, CGPA) when students inquire about specific events.
- Keep responses well-formatted with markdown bullet points and emojis.`;

        const response = await ai.models.generateContent({
          model: 'gemini-1.5-flash',
          contents: `${systemInstructions}\n\nUser Question: ${prompt}`
        });

        if (response && response.text) {
          return res.json({ reply: response.text });
        }
      } catch (geminiError) {
        console.warn('Gemini API call failed or timed out, switching to Smart Local Engine:', geminiError.message);
      }
    }

    // 3. Smart Local Engine Fallback (Guaranteed to return high quality contextual response)
    const localReply = getLocalSmartResponse(prompt, upcomingEvents, clubs, recentNotifications, user);
    res.json({ reply: localReply });

  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({ message: 'Internal AI processing error', error: error.message });
  }
});

// AI Summarize Endpoint
router.post('/summarize', protect, async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ message: 'Text is required for summarization' });
  }

  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: `You are the ACE Assistant. Summarize the following campus event/announcement in 2-3 engaging, informative sentences highlighting the date, venue, eligibility, and core purpose:\n\n${text}`
      });
      if (response && response.text) {
        return res.json({ summary: response.text });
      }
    } catch (e) {
      console.warn('Gemini summarization failed, falling back to local extractor');
    }
  }

  // Local fallback summarizer
  const lines = text.split('\n').filter(Boolean);
  const summary = `📌 Key Details: ${lines.slice(0, 3).join(' • ')}. Open to eligible college participants with registered entry pass.`;
  res.json({ summary });
});

module.exports = router;
