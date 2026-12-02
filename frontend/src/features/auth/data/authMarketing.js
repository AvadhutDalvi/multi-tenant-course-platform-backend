// Shared marketing content for the redesigned authentication pages.
// LoginPage and RegisterPage can eventually read from this file to keep hero
// copy and floating widget data consistent without moving authentication logic.

const brand = {
  name: "EduSphere",
  mark: "E",
  tagline: "Learning OS",
};

export const loginMarketing = {
  page: "login",
  brand,
  badge: "Continue your learning path",
  heading: "Master skills with a workspace built for",
  accent: "momentum.",
  description:
    "Pick up where you left off with courses, progress insights, and project-based learning in one focused dashboard.",
  features: [
    {
      icon: "01",
      title: "Track progress",
      description: "See course completion, streaks, and weekly learning activity.",
    },
    {
      icon: "02",
      title: "Build projects",
      description: "Practice with guided lessons, assignments, and real outcomes.",
    },
    {
      icon: "03",
      title: "Learn faster",
      description: "Keep every course, lecture, and milestone organized.",
    },
    {
      icon: "04",
      title: "Stay focused",
      description: "Return to a clean dashboard designed around next actions.",
    },
  ],
  widgets: [
    {
      icon: "82%",
      label: "Course progress",
      value: "React Fundamentals",
      position: "-top-3 left-4",
    },
    {
      icon: "7d",
      label: "Learning streak",
      value: "Keep it up",
      position: "right-0 top-16",
    },
    {
      icon: "+7",
      label: "Weekly learning",
      value: "Hours completed",
      position: "bottom-8 left-8",
    },
  ],
  illustration: {
    eyebrow: "Dashboard preview",
    title: "Your learning command center",
  },
};

export const registerMarketing = {
  page: "register",
  brand,
  badge: "Start building your skills",
  heading: "Create your learning account for",
  accent: "growth.",
  description:
    "Join EduSphere to access project-based courses, structured lectures, progress tracking, and educator-ready workflows.",
  features: [
    {
      icon: "01",
      title: "Project-based courses",
      description: "Learn by building practical, portfolio-ready work.",
    },
    {
      icon: "02",
      title: "HD lessons",
      description: "Follow clear lecture paths with supporting resources.",
    },
    {
      icon: "03",
      title: "Practice and assess",
      description: "Reinforce learning with assignments and checkpoints.",
    },
    {
      icon: "04",
      title: "Role-ready access",
      description: "Join as a student or educator with the existing auth flow.",
    },
  ],
  widgets: [
    {
      icon: "12+",
      label: "Courses enrolled",
      value: "Start strong",
      position: "-top-3 left-8",
    },
    {
      icon: "7d",
      label: "Learning streak",
      value: "Build consistency",
      position: "right-0 top-20",
    },
    {
      icon: "5",
      label: "Certificates",
      value: "Earn milestones",
      position: "bottom-8 left-10",
    },
  ],
  illustration: {
    eyebrow: "Course preview",
    title: "A modern space to learn",
  },
};
