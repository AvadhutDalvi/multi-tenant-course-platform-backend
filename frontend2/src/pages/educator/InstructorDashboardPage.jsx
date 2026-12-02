import { useInstructorCourses } from "../../features/courses/hooks/useInstructorCourses";
import { useNavigate } from "react-router-dom";



function InstructorDashboardPage() {

  const navigate = useNavigate();
  const { courses,owner, loading, error } = useInstructorCourses();

  if (loading) return null;
  if (error) return null;

  

  const formattedCourses = courses.map((course) => ({
    title: course.title,
    id: course._id,
    status:
      course.status === "published"
        ? "Live"
        : course.status === "review"
          ? "Reviewing"
          : "Draft",

    students: (course.students || 0).toLocaleString(),

    revenue: `$${(course.estimatedGrossRevenue || 0).toLocaleString()}`,

    tone: "from-[#8af1eb] to-[#dffaf6]", // keep static (UI only)
  }));

  const totalStudents = courses.reduce(
    (sum, c) => sum + (c.students || 0),
    0
  );

  const totalRevenue = courses.reduce(
    (sum, c) => sum + (c.estimatedGrossRevenue || 0),
    0
  );
  const publishedCourses = courses.filter((course) => course.status === "published").length;
  const coursesInReview = courses.filter((course) => course.status === "review").length;
  const draftCourses = courses.filter((course) => course.status === "draft").length;
  const publicationRate = courses.length
    ? Math.round((publishedCourses / courses.length) * 100)
    : 0;

  const stats = [
    {
      label: "Total Students",
      value: totalStudents.toLocaleString(),
      footnote: "Across your courses",
      accent: "text-emerald-500",
      type: "students",
    },
    {
      label: "Estimated Gross Revenue",
      value: `$${totalRevenue.toLocaleString()}`,
      footnote: "Estimate at current course prices",
      accent: "text-slate-400",
      type: "revenue",
    },
    {
      label: "Published Courses",
      value: publishedCourses.toLocaleString(),
      footnote: "Visible to students",
      accent: "text-indigo-500",
      type: "courses",
    },
  ];

  function StatCard({ stat }) {
    if (stat.type === "revenue") {
      return (
        <article className="rounded-[26px] bg-white p-6 shadow-sm shadow-slate-200/70">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                {stat.label}
              </p>
              <p className="mt-3 text-[2rem] font-semibold tracking-tight text-slate-900">
                {stat.value}
              </p>
            </div>
            <div className="rounded-full bg-indigo-50 p-2 text-indigo-500">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
                <path d="M4 17 10 11l4 4 6-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <p className="mt-6 text-xs leading-5 text-slate-400">
            Based on recorded purchases and current course prices; not settled payment revenue.
          </p>
        </article>
      );
    }

    return (
      <article className="rounded-[26px] bg-white p-6 shadow-sm shadow-slate-200/70">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              {stat.label}
            </p>
            <p className="mt-3 text-[2rem] font-semibold tracking-tight text-slate-900">
              {stat.value}
            </p>
          </div>
          <div className="rounded-full bg-indigo-50 p-2 text-indigo-500">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
              <path d="M8 11a4 4 0 1 1 8 0 4 4 0 0 1-8 0Zm-4 7a6 6 0 0 1 12 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M18 9h4M20 7v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <p className={`mt-8 text-sm font-semibold ${stat.accent}`}>{stat.footnote}</p>
      </article>
    );
  }

  function CourseRow({ course }) {
    const isLive = course.status === "Live";

    return (
      <div className="grid grid-cols-[minmax(0,1.8fr)_0.8fr_0.8fr_0.8fr_0.45fr] items-center gap-4 border-t border-slate-100 px-5 py-4 text-sm text-slate-600">
        <div className="flex items-center gap-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${course.tone}`}>
            <div className="h-4 w-4 rounded-sm border border-slate-400/40 bg-white/60" />
          </div>
          <p className="max-w-[14rem] font-medium leading-5 text-slate-900">{course.title}</p>
        </div>

        <div>
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${isLive
                ? "bg-emerald-50 text-emerald-500"
                : "bg-indigo-50 text-indigo-500"
              }`}
          >
            {course.status}
          </span>
        </div>

        <p className="font-medium text-slate-700">{course.students}</p>
        <p className="font-medium text-slate-700">{course.revenue}</p>

        <div className="flex items-center gap-3 text-slate-400">
          <button type="button" className="transition hover:text-slate-700">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
              <path d="m4 20 4.5-1 9.2-9.2a1.8 1.8 0 0 0 0-2.55l-.95-.95a1.8 1.8 0 0 0-2.55 0L5 15.5 4 20Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="transition hover:text-slate-700">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="text-[2.2rem] font-semibold tracking-tight text-slate-900">
            Welcome back, {owner}.
          
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review your enrollments, course publication status, and revenue estimate.
          </p>
        </div>

        <button
          onClick={() => navigate("/dashboard/create-course")}
          type="button"
          aria-label="Create new course"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-500 hover:scale-[1.02]"
        >
          <span className="text-base leading-none">+</span>
          <span>Create New Course</span>
        </button>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_360px]">
        <div className="overflow-hidden rounded-[28px] bg-white shadow-sm shadow-slate-200/70">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Recent Courses</h2>
            </div>
            <button type="button" className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-500">
              View All Courses
            </button>
          </div>

          <div className="grid grid-cols-[minmax(0,1.8fr)_0.8fr_0.8fr_0.8fr_0.45fr] gap-4 border-t border-slate-100 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300">
            <p>Thumbnail &amp; Title</p>
            <p>Status</p>
            <p>Students</p>
            <p>Est. Gross</p>
            <p>Actions</p>
          </div>

          <div>
            {formattedCourses.map((course) => (
              <CourseRow key={course.id} course={course} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] bg-white shadow-sm shadow-slate-200/70">
          <div className="px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Course Status</h2>
            <p className="mt-1 text-sm text-slate-400">Current counts by publication state</p>
          </div>

          <div className="divide-y divide-slate-100 px-5">
            {[
              ["Published", publishedCourses],
              ["In review", coursesInReview],
              ["Draft", draftCourses],
            ].map(([label, count]) => (
              <div key={label} className="flex items-center justify-between py-4 text-sm">
                <span className="text-slate-500">{label}</span>
                <span className="font-semibold text-slate-900">{count}</span>
              </div>
            ))}
          </div>

        </div>
      </section>

      <section className="overflow-hidden rounded-[30px] bg-[linear-gradient(135deg,#3f37a3_0%,#342a90_60%,#2f2579_100%)] p-8 text-white shadow-xl shadow-indigo-200/60">
        <div className="max-w-3xl">
          <h2 className="text-[2rem] font-semibold tracking-tight">
            Course publication overview
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">
            {publishedCourses} of {courses.length} courses are published and available to students.
          </p>
        </div>

        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
            <span>Published courses</span>
            <span className="text-base text-white">{publicationRate}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/15">
            <div className="h-2 rounded-full bg-indigo-300" style={{ width: `${publicationRate}%` }} />
          </div>
        </div>
      </section>
    </div>
  );
}

export default InstructorDashboardPage;
