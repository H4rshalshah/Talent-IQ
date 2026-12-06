import axiosInstance from "../lib/axios";

// AI calls run a retrieval + LLM round-trip and legitimately take 30-90s, so
// they opt out of the fast read timeout (see lib/axios.js).
const AI_REQUEST = { longRunning: true };

export const interviewApi = {
  createAiInterview: async (data) => {
    const response = await axiosInstance.post("/interviews/ai/create", data, AI_REQUEST);
    return response.data;
  },

  getAiQuestion: async (interviewId) => {
    const response = await axiosInstance.post(
      "/interviews/ai/question",
      { interviewId },
      AI_REQUEST
    );
    return response.data;
  },

  submitAiAnswer: async ({ interviewId, questionId, answer }) => {
    const response = await axiosInstance.post(
      "/interviews/ai/answer",
      {
        interviewId,
        questionId,
        answer,
      },
      AI_REQUEST
    );
    return response.data;
  },

  completeAiInterview: async (interviewId) => {
    const response = await axiosInstance.post(
      "/interviews/ai/complete",
      { interviewId },
      AI_REQUEST
    );
    return response.data;
  },

  listInterviews: async () => {
    const response = await axiosInstance.get("/interviews");
    return response.data;
  },

  getInterviewById: async (id) => {
    const response = await axiosInstance.get(`/interviews/${id}`);
    return response.data;
  },

  abortInterview: async (id) => {
    const response = await axiosInstance.post(`/interviews/${id}/abort`);
    return response.data;
  },

  getDashboardData: async () => {
    const response = await axiosInstance.get("/dashboard");
    return response.data;
  },
};
