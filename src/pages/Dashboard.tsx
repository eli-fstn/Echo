import { useState, useRef } from "react";
import Navbar from "../components/layout/Navbar";
import SubjectCard from "../components/ui/SubjectCard";
import Button from "../components/ui/Button";
import Footer from "../components/layout/Footer.tsx";
import logo from "../assets/Echo-Logo.png";
import { calculateGWA, calculateWeightedGrade, TotalUnits, TotalWeighted, LatinHonor } from "../utils/calculateGwa.ts";
import type { Subject } from "../utils/calculateGwa.ts";
import TypingText from "../components/ui/TypingText.tsx";
import RestrictionCard from "../components/ui/RestrictionCard.tsx";

function Dashboard() {
  const [downloading, setDownloading] = useState<boolean>(false);
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);
  const scheduleRef = useRef<null>(null);
  const [gwa, setGwa] = useState<string | null>(null);
  const [reportSubjects, setReportSubjects] = useState<Subject[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([
    { id: crypto.randomUUID(), subjectName: "", grade: "", units: "" },
  ]);
  const [restrictions, setRestrictions] = useState({
    maxGwaForCumLaude: "1.75",
    maxGwaForMagna: "1.45",
    maxGwaForSumma: "1.20",
    minGradeForCumLaude: "",
    minGradeForMagna: "",
    minGradeForSumma: "",
    noFailedGrades: false,
  });
  const [confirmedRestrictions, setConfirmedRestrictions] = useState(restrictions);
  const [, setRestrictionsConfirmed] = useState(false);
  const honorResult = LatinHonor(parseFloat(gwa ?? ""), reportSubjects, confirmedRestrictions);
  const isDisqualified = honorResult.startsWith("Not eligible");
  const isBelowPassing = honorResult.startsWith("Below passing");
  const isFailed = honorResult.startsWith("Failed");

  const addSubject = () => {
    setSubjects((prev) => [...prev, { id: crypto.randomUUID(), subjectName: "", grade: "", units: "" }]);
  };

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSubject = (id: string, field: "subjectName" | "grade" | "units", value: string) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const calculateGrades = () => {
    const hasEmptyFields = subjects.some(
      (s) => s.grade.trim() === "" || s.units.trim() === ""
    );

    if (hasEmptyFields) {
      setError("Grades or Units field can not be empty.");
      setGwa(null);
      return;
    }

    setError(null);
    setGwa(calculateGWA(subjects));
    setReportSubjects(subjects);
  };

  const handleDownload = async () => {
    const { toPng } = await import("html-to-image");

    if (!scheduleRef.current) return;
    setDownloading(true);

    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    );

    try {
      const dataUrl = await toPng(scheduleRef.current);
      const link = document.createElement("a");
      link.download = "Echo - GWA Summarization Report.png";
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  const date = new Date();
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date);

  const time24 = date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const updateRestrictions = () => {
    setConfirmedRestrictions(restrictions);
    setRestrictionsConfirmed(true);
    setIsConfirmed(true);
  };

  return (
    <div className="bg-[#FBF8F3] min-h-screen flex flex-col" id="dashboard">
      <Navbar />

      <header className="w-[calc(100%-2rem)] max-w-4xl mx-auto text-center pt-10 sm:pt-14">
        <h1 className="text-3xl font-bold tracking-tight text-[#232323]">
          Free GWA Calculator for College Students
        </h1>
        <p className="mt-4 text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
          Calculate your General Weighted Average (GWA), review your weighted
          grades, and check your academic standing using customizable
          restrictions with Echo.
        </p>
        <div className="mt-3">
          <TypingText text="Know where your GWA is headed." speed={50} />
        </div>
      </header>

      {/* CARD */}
      <div className="bg-white flex-col flex justify-center items-center w-[calc(100%-2rem)] sm:w-fit mx-auto shadow-sm rounded overflow-hidden mb-10">
        <p className="bg-[#232323] font-semibold text-sm w-full text-white px-3 py-1">Calculate your grades</p>

        <div className="px-3 sm:px-5 mt-5 flex flex-col gap-3 w-full">
          {subjects.map((s, index) => (
            <SubjectCard
              key={s.id}
              subjectName={s.subjectName}
              grades={s.grade}
              units={s.units}
              onSubjectNameChange={(v: string) => updateSubject(s.id, "subjectName", v)}
              onGradeChange={(v: string) => updateSubject(s.id, "grade", v)}
              onUnitsChange={(v: string) => updateSubject(s.id, "units", v)}
              onRemove={() => removeSubject(s.id)}
              canRemove={index !== 0}
              showError={error !== null}
            />
          ))}
        </div>

        {error && <p className="text-xs text-red-500 text-center mt-2 px-3">{error}</p>}

        <div className="my-3 flex flex-row flex-wrap justify-center gap-3 px-3">
          <Button onClick={addSubject}>
            <span className="font-mono px-3 py-1 rounded text-xs text-[#232323] border border-[#232323] hover:bg-[#232323] hover:text-white transition duration-200">+ Add Subject</span>
          </Button>

          <Button onClick={calculateGrades}>
            <span className="font-mono px-3 py-1 rounded text-xs text-white border border-[#232323] bg-[#232323] hover:bg-white hover:text-[#232323] transition duration-200">Calculate GWA</span>
          </Button>
        </div>
      </div>

      {/* SUMMARY REPORT */}
      {gwa !== null && (
        <div className="mb-10 mx-auto w-[calc(100%-2rem)] max-w-198.5">
          <div className="overflow-x-auto">
            <div className="bg-white shadow w-198.5 rounded">
              <div ref={scheduleRef} className="bg-white py-3 px-5">

                <p className="font-bold text-[1.3rem] text-center mt-3">GWA Summary Report</p>

                <div className="mt-3 flex flex-col text-center">
                  <p className="text-xs">Your GWA:</p>
                  <p className={`font-mono text-[2rem] font-bold ${parseFloat(gwa) >= 4  ? "text-red-500" : ""}`}>{gwa}</p>
                </div>

                {gwa !== null && (
                  <p className={`text-xs font-semibold font-mono whitespace-nowrap w-fit mx-auto border px-4 py-1 rounded-2xl text-center mt-3 ${isDisqualified || isFailed || isBelowPassing ? "text-red-500 border-red-200 bg-red-50" : ""}`}>
                    {honorResult}
                  </p>
                )}

                {/* TABLE */}
                <table className="border border-gray-200 w-full mt-5">
                  <thead>
                    <tr className="grid grid-cols-[3fr_.5fr_.5fr_.7fr] text-xs font-bold gap-5 px-3 py-2 text-gray-500 bg-gray-100 tracking-wide uppercase">
                      <td className="">Subjects</td>
                      <td className="">Grades</td>
                      <td className="">Units</td>
                      <td className="">Weighted</td>
                    </tr>
                  </thead>
                  <tbody>
                    {reportSubjects.map((s) => (
                      <tr key={s.id} className="grid grid-cols-[3fr_.5fr_.5fr_.7fr] gap-5 py-2 mx-3 border-b border-b-gray-100">
                        <td className="text-xs font-mono truncate">{s.subjectName}</td>
                        <td className="text-xs font-mono">{s.grade}</td>
                        <td className="text-xs font-mono">{s.units}</td>
                        <td className="text-xs font-mono">{calculateWeightedGrade(s)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* DETAILS */}
                <div className="border-t border-t-gray-200 mt-5 pt-5 grid grid-cols-2 gap-3 items-start">

                  {/* TOP LEFT — Summary */}
                  <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                    <p className="font-bold text-gray-700 uppercase tracking-wide text-[0.7rem] mb-3">Summary</p>
                    <div className="flex flex-col gap-1 font-mono text-xs">
                      <div className="flex justify-between items-center whitespace-nowrap">
                        <span className="text-gray-500 text-xs">Total Subjects</span>
                        <span>{reportSubjects.length}</span>
                      </div>
                      <div className="flex justify-between items-center whitespace-nowrap">
                        <span className="text-gray-500 text-xs">Total Units</span>
                        <span>{TotalUnits(reportSubjects)}</span>
                      </div>
                      <div className="flex justify-between items-center whitespace-nowrap">
                        <span className="text-gray-500 text-xs">Total Weighted</span>
                        <span>{TotalWeighted(reportSubjects)}</span>
                      </div>
                    </div>
                  </div>

                  {/* TOP RIGHT — How this was calculated */}
                  <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                    <p className="font-bold text-gray-700 uppercase tracking-wide text-[0.7rem] mb-3">How this was calculated</p>
                    <div className="font-mono text-xs text-gray-600 flex flex-col gap-1">
                      <p>GWA = Σ(Grade × Units) ÷ Σ(Units)</p>
                      <p>= {TotalWeighted(reportSubjects)} ÷ {TotalUnits(reportSubjects)}</p>
                      <p className="font-bold text-gray-800">= {gwa}</p>
                    </div>
                  </div>

                  {/* BOTTOM LEFT — Lowest Allowable Grade (conditional) */}
                  {[confirmedRestrictions.minGradeForSumma, confirmedRestrictions.minGradeForMagna, confirmedRestrictions.minGradeForCumLaude].some((v) => v.trim() !== "") && (
                    <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                      <p className="font-bold text-gray-700 uppercase tracking-wide text-[0.7rem] mb-3">Lowest Allowable Grade</p>
                      <div className="flex flex-col gap-1 font-mono text-xs">
                        <div className="flex justify-between whitespace-nowrap">
                          <span className="text-gray-500">Summa Cum Laude</span>
                          <span>{confirmedRestrictions.minGradeForSumma}</span>
                        </div>
                        <div className="flex justify-between whitespace-nowrap">
                          <span className="text-gray-500">Magna Cum Laude</span>
                          <span>{confirmedRestrictions.minGradeForMagna}</span>
                        </div>
                        <div className="flex justify-between whitespace-nowrap">
                          <span className="text-gray-500">Cum Laude</span>
                          <span>{confirmedRestrictions.minGradeForCumLaude}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BOTTOM RIGHT — Latin Honor Qualifications */}
                  <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                    <p className="font-bold text-gray-700 uppercase tracking-wide text-[0.7rem] mb-3">Latin Honor Qualifications</p>
                    <div className="flex flex-col gap-1 font-mono text-xs">
                      <div className="flex justify-between whitespace-nowrap">
                        <span className="text-gray-500">Summa Cum Laude</span>
                        <span>1.00 – {confirmedRestrictions.maxGwaForSumma}</span>
                      </div>
                      <div className="flex justify-between whitespace-nowrap">
                        <span className="text-gray-500">Magna Cum Laude</span>
                        <span>{(parseFloat(confirmedRestrictions.maxGwaForSumma) + 0.01).toFixed(2)} – {confirmedRestrictions.maxGwaForMagna}</span>
                      </div>
                      <div className="flex justify-between whitespace-nowrap">
                        <span className="text-gray-500">Cum Laude</span>
                        <span>{(parseFloat(confirmedRestrictions.maxGwaForMagna) + 0.01).toFixed(2)} – {confirmedRestrictions.maxGwaForCumLaude}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* LICENSE */}
                <div className="border-t border-t-gray-200 my-5 pt-5">
                  <p className="text-xs text-center text-gray-500">Generated with</p>
                  <div className="grid grid-cols-2 items-center gap-70">
                    <div className="flex flex-col items-start">
                      <div className="flex flex-row items-center">
                        <img src={logo} alt="Echo Logo" className="w-7 h-7 rounded mr-1" loading="lazy"/>
                        <p className="font-mono text-[#232323] mt-1 text-[1.2rem]">Echo</p>
                      </div>
                      <p className="text-xs font-[Amaranth] mt-1 italic">Know where your GWA is headed.</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-sm">{formattedDate}</p>
                      <p className="font-mono text-gray-500 text-xs">{time24}</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
          <p className="text-gray-400 text-xs sm:hidden mt-1">Swipe sideways to see the full report.</p>

          {subjects.length > 0 && (
            <div className="text-center my-5">
              <Button onClick={() => handleDownload()} disabled={downloading}>
                <span className="border border-gray-200 text-sm font-mono bg-[#232323] text-white rounded-md shadow px-4 py-1 hover:scale-105 transition-all duration-100">{downloading ? "Downloading..." : "Download Report"}</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* RESTRICTION CARD */}
      <div className="bg-white flex-col flex justify-center items-center w-[calc(100%-2rem)] sm:w-fit mx-auto shadow-sm rounded overflow-hidden mb-10">
        <p className="bg-[#232323] font-semibold text-sm w-full text-white px-3 py-1">Restrictions (Optional)</p>

        <div className="w-full">
          <RestrictionCard
              maxGwaForCumLaude={restrictions.maxGwaForCumLaude}
              maxGwaForMagna={restrictions.maxGwaForMagna}
              maxGwaForSumma={restrictions.maxGwaForSumma}
              minGradeForCumLaude={restrictions.minGradeForCumLaude}
              minGradeForMagna={restrictions.minGradeForMagna}
              minGradeForSumma={restrictions.minGradeForSumma}
              noFailedGrades={restrictions.noFailedGrades}
              onMaxGwaForCumLaudeChange={(v) => setRestrictions((prev) => ({ ...prev, maxGwaForCumLaude: v }))}
              onMaxGwaForMagnaChange={(v) => setRestrictions((prev) => ({ ...prev, maxGwaForMagna: v }))}
              onMaxGwaForSummaChange={(v) => setRestrictions((prev) => ({ ...prev, maxGwaForSumma: v }))}
              onMinGradeForCumLaudeChange={(v) => setRestrictions((prev) => ({ ...prev, minGradeForCumLaude: v }))}
              onMinGradeForMagnaChange={(v) => setRestrictions((prev) => ({ ...prev, minGradeForMagna: v }))}
              onMinGradeForSummaChange={(v) => setRestrictions((prev) => ({ ...prev, minGradeForSumma: v }))}
              onNoFailedGradesChange={(v) => setRestrictions((prev) => ({ ...prev, noFailedGrades: v }))}
            />
        </div>

        <div className="my-3 flex flex-row gap-3">
          <Button onClick={updateRestrictions}>
            <span className="font-mono px-3 py-1 rounded text-xs text-white border border-[#232323] bg-[#232323] hover:bg-white hover:text-[#232323] transition duration-200">{isConfirmed ? "Confirmed" : "Confirm"}</span>
          </Button>
        </div>
      </div>

      {/* SEO CONTENT */}
      <main className="w-[calc(100%-2rem)] max-w-4xl mx-auto mb-16">
        <section aria-labelledby="about-echo" className="mb-12">
          <h2 id="about-echo" className="text-2xl sm:text-3xl font-bold text-[#232323] mb-4">
            Calculate Your General Weighted Average with Echo
          </h2>
          <div className="space-y-4 text-sm sm:text-base leading-7 text-gray-700">
            <p>
              Echo is a GWA calculator designed to help college students calculate
              their General Weighted Average using the grades and units of their
              subjects. Enter each subject, its grade, and its corresponding units
              to generate a GWA summary report.
            </p>
            <p>
              The calculator also shows each subject’s weighted grade and provides
              a breakdown of the total subjects, total units, and total weighted
              grades used in the computation. You can download the generated GWA
              summary report for your own reference.
            </p>
          </div>
        </section>

        <section aria-labelledby="how-gwa-works" className="mb-12">
          <h2 id="how-gwa-works" className="text-2xl sm:text-3xl font-bold text-[#232323] mb-4">
            How to Calculate GWA
          </h2>
          <div className="space-y-4 text-sm sm:text-base leading-7 text-gray-700">
            <p>
              General Weighted Average (GWA) is calculated by multiplying each
              subject grade by its corresponding number of units, adding the
              weighted grades, and dividing the result by the total number of
              units.
            </p>
            <div className="bg-white border border-gray-200 rounded-lg p-5 text-center">
              <p className="font-semibold text-[#232323] mb-2">GWA Formula</p>
              <p className="font-mono text-sm sm:text-base">
                GWA = Σ (Grade × Units) ÷ Σ Units
              </p>
            </div>
            <p>
              For example, a subject with a grade of 1.50 and 3 units contributes
              4.50 to the total weighted grades. Repeat this calculation for each
              subject, then divide the sum of the weighted grades by the sum of
              all subject units. Echo performs these calculations automatically
              after you enter your subjects.
            </p>
            <p>
              Grading scales and computation policies may differ between schools
              and universities. Use the grading system and unit values that apply
              to your institution when entering your academic records.
            </p>
          </div>
        </section>

        <section aria-labelledby="echo-features" className="mb-12">
          <h2 id="echo-features" className="text-2xl sm:text-3xl font-bold text-[#232323] mb-5">
            GWA Calculator Features
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <article className="bg-white border border-gray-200 rounded-lg p-5">
              <h3 className="font-semibold text-lg text-[#232323] mb-2">
                Weighted GWA Calculation
              </h3>
              <p className="text-sm leading-6 text-gray-600">
                Calculate your GWA using the grade and unit value of every subject.
                Echo also displays the weighted grade for each entry.
              </p>
            </article>
            <article className="bg-white border border-gray-200 rounded-lg p-5">
              <h3 className="font-semibold text-lg text-[#232323] mb-2">
                Customizable Academic Restrictions
              </h3>
              <p className="text-sm leading-6 text-gray-600">
                Adjust the GWA thresholds, minimum grade requirements, and failed-
                grade condition used by the calculator to reflect the criteria
                you want to check.
              </p>
            </article>
            <article className="bg-white border border-gray-200 rounded-lg p-5">
              <h3 className="font-semibold text-lg text-[#232323] mb-2">
                Latin Honors Assessment
              </h3>
              <p className="text-sm leading-6 text-gray-600">
                Review the calculator’s Latin honors assessment based on the GWA
                and the restrictions you have confirmed.
              </p>
            </article>
            <article className="bg-white border border-gray-200 rounded-lg p-5">
              <h3 className="font-semibold text-lg text-[#232323] mb-2">
                Downloadable GWA Summary
              </h3>
              <p className="text-sm leading-6 text-gray-600">
                Generate a summary containing your GWA, subject grades, units,
                weighted grades, and computation details, then download it as an
                image.
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="latin-honors" className="mb-12">
          <h2 id="latin-honors" className="text-2xl sm:text-3xl font-bold text-[#232323] mb-4">
            Understanding Latin Honors and GWA Restrictions
          </h2>
          <div className="space-y-4 text-sm sm:text-base leading-7 text-gray-700">
            <p>
              Latin honors commonly include Cum Laude, Magna Cum Laude, and
              Summa Cum Laude. The academic requirements for these distinctions
              are set by each university and may include GWA limits, minimum
              subject grades, and rules concerning failed subjects.
            </p>
            <p>
              Echo lets you customize the restriction values used in its
              assessment. This is useful when you want to compare your computed
              GWA against a particular set of academic criteria. However, the
              result is an estimate based on the values entered and should not be
              treated as an official confirmation of Latin honors eligibility.
              Always consult your university’s current student handbook or
              registrar for its official requirements.
            </p>
          </div>
        </section>

        <section aria-labelledby="gwa-faq">
          <h2 id="gwa-faq" className="text-2xl sm:text-3xl font-bold text-[#232323] mb-5">
            Frequently Asked Questions About GWA
          </h2>
          <div className="space-y-3">
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                What does GWA mean?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                GWA stands for General Weighted Average. It represents the
                average of your subject grades when each grade is weighted
                according to the number of units assigned to that subject.
              </p>
            </details>
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                How do I calculate my GWA?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Multiply each subject grade by its units, add all the weighted
                grades, and divide the sum by the total units. You can enter your
                grades and units in the Echo GWA calculator to generate the
                computation automatically.
              </p>
            </details>
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                Why do subject units matter when calculating GWA?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Units determine how much each subject contributes to the weighted
                average. A subject with more units has a greater effect on the
                computed GWA than a subject with fewer units, assuming the grades
                are different.
              </p>
            </details>
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                Is GWA the same as GPA?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                GWA and GPA both describe academic performance, but their grading
                scales and calculation methods can vary by institution and
                country. They should not be treated as directly interchangeable
                without checking the applicable grading system.
              </p>
            </details>
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                Can I use Echo to check my Latin honors eligibility?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Yes. You can enter your grades and units, customize the academic
                restrictions, and review the resulting Latin honors assessment.
                The result depends on the values entered and is not an official
                university evaluation.
              </p>
            </details>
            <details className="bg-white border border-gray-200 rounded-lg p-4">
              <summary className="font-semibold text-[#232323] cursor-pointer">
                Do all universities use the same GWA and Latin honors requirements?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                No. Grading systems, unit policies, and Latin honors requirements
                can differ between universities. Check your institution’s
                official guidelines and adjust Echo’s optional restrictions
                accordingly.
              </p>
            </details>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Dashboard;