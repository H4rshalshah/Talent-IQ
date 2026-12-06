import axiosInstance from "../lib/axios";

export const careerRoadmapApi = {
  getCareerRoadmap: async () => {
    const response = await axiosInstance.get("/career-roadmap");
    return response.data;
  },
  generateCareerRoadmap: async (data) => {
    // LLM generation — exempt from the fast read timeout.
    const response = await axiosInstance.post("/career-roadmap/generate", data, {
      longRunning: true,
    });
    return response.data;
  },
};
