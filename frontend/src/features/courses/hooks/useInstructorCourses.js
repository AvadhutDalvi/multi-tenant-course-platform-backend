import { useEffect, useState } from "react";
import api from "../../../services/api";

export function useInstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [owner,setOwner]=useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchCourses = async () => {
      try {
        setLoading(true);

        const res = await api.get("/course/creator");

        if (!isMounted) return;

        setCourses(res.data.courses || []);
        setOwner(res.data.owner || "");
      } catch (err) {
        console.error(err);
        if (!isMounted) return;

        setError("Failed to load instructor courses");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCourses();

    return () => {
      isMounted = false;
    };
  }, []);

  const publishCourse = async (courseId) => {
    const response = await api.patch(`/course/${courseId}/publish`);
    const publishedCourse = response.data?.course;

    if (!publishedCourse) {
      throw new Error("The publish response did not include the updated course.");
    }

    setCourses((currentCourses) =>
      currentCourses.map((course) =>
        course._id === courseId ? { ...course, ...publishedCourse } : course
      )
    );

    return publishedCourse;
  };

  return { courses, owner, loading, error, publishCourse };
}