import axiosInstance from "../lib/axios";

export const codeReviewApi = {
  reviewCode: async (data) => {
    // LLM review — exempt from the fast read timeout.
    const response = await axiosInstance.post("/code/review", data, { longRunning: true });
    return response.data;
  },
};
