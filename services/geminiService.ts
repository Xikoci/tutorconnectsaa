export const generateLessonPlan = async (
  subject: string,
  grade: string,
  topic: string
): Promise<string> => {
  try {
    const response = await fetch('/api/gemini/lesson-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, grade, topic }),
    });
    const data = await response.json();
    if (!response.ok) {
      return data.error || 'AI features are currently unavailable.';
    }
    return data.text || "I'm sorry, I couldn't generate a lesson plan at this moment.";
  } catch (error) {
    console.error('Error generating lesson plan:', error);
    return 'Error: Unable to connect to AI services. Please try again later.';
  }
};

export const chatWithAITutor = async (
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  message: string
): Promise<string> => {
  try {
    const response = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history, message }),
    });
    const data = await response.json();
    if (!response.ok) {
      return data.error || 'The Study Buddy is currently unavailable.';
    }
    return data.text || "I'm sorry, I'm having trouble thinking right now.";
  } catch (error) {
    console.error('Error in AI tutor chat:', error);
    return "I'm experiencing some technical difficulties. Let's try again in a bit!";
  }
};
