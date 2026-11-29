import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Sidebar from "../components/Sidebar.jsx";
import CodeViewer from "../components/CodeViewer.jsx";
import NarrationPanel from "../components/sim/NarrationPanel.jsx";
import ExecutionSteps from "../components/ExecutionSteps.jsx";
import NQueensVisualization from "../components/NQueensVisualization.jsx";
import PlaybackBar from "../components/PlaybackBar.jsx";
import { buildNQueensSteps } from "../logic/nQueensSimulation.js";
import { algorithmMap } from "../data/algorithms.js";
import ComplexitySummary from "../components/ComplexitySummary.jsx";

function SizeBtn({ size, activeSize, onClick }) {
  const isActive = size === activeSize;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      aria-pressed={isActive}
      className={`rounded-2xl px-4 py-2.5 text-sm font-black shadow transition ${
        isActive
          ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {size}x{size}
    </motion.button>
  );
}

export default function NQueensPage() {
  const algorithm = algorithmMap["n-queens"];
  const [boardSize, setBoardSize] = useState(4);
  const [steps, setSteps] = useState(() => buildNQueensSteps(4));
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(480);
  const [solutionIndex, setSolutionIndex] = useState(0);

  const handleSizeChange = (size) => {
    setBoardSize(size);
    setSteps(buildNQueensSteps(size));
    setCurrentStep(0);
    setIsPlaying(false);
    setSolutionIndex(0);
  };
  const goNext = () => setCurrentStep((s) => Math.min(steps.length - 1, s + 1));
  const goPrev = () => setCurrentStep((s) => Math.max(0, s - 1));

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (currentStep >= steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const timer = setTimeout(
      () => setCurrentStep((s) => Math.min(s + 1, steps.length - 1)),
      speed,
    );
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, steps.length, speed]);

  const step = steps[currentStep] || steps[0];
  return (
    <div className="mx-auto flex w-full gap-6 px-4 py-8">
      <Sidebar />
      <div className="min-w-0 flex-1 space-y-5">
        <section className="neo-panel p-6">
          <h1 className="text-4xl font-black sm:text-5xl">{algorithm.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            {algorithm.description}
          </p>
        </section>

        <PlaybackBar
          isPlaying={isPlaying}
          speed={speed}
          setSpeed={setSpeed}
          currentStep={currentStep}
          totalSteps={steps.length}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onPrevious={() => {
            setIsPlaying(false);
            goPrev();
          }}
          onNext={() => {
            setIsPlaying(false);
            goNext();
          }}
          onEnd={() => {
            setIsPlaying(false);
            setCurrentStep(steps.length - 1);
          }}
          onReset={() => {
            setIsPlaying(false);
            setCurrentStep(0);
          }}
        >
          {[4, 5, 6].map((size) => (
            <SizeBtn
              key={size}
              size={size}
              activeSize={boardSize}
              onClick={() => handleSizeChange(size)}
            />
          ))}
        </PlaybackBar>

        <NQueensVisualization step={step} />
        <NarrationPanel narration={step.explanation} isPlaying={isPlaying} />
        {currentStep === steps.length - 1 && (
          <section className="neo-panel p-5" aria-label="Solutions">
            <h2 className="text-2xl font-black">
              {step.solutions.length} solutions found
            </h2>
            <p className="mt-1 text-sm">
              Solution {solutionIndex + 1} of {step.solutions.length}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="soft-button min-h-11 px-4"
                disabled={solutionIndex === 0}
                onClick={() => setSolutionIndex((i) => i - 1)}
              >
                Previous solution
              </button>
              <button
                type="button"
                className="soft-button min-h-11 px-4"
                disabled={solutionIndex >= step.solutions.length - 1}
                onClick={() => setSolutionIndex((i) => i + 1)}
              >
                Next solution
              </button>
            </div>
            <div className="mt-3">
              <NQueensVisualization
                step={step}
                solution={step.solutions[solutionIndex]}
              />
            </div>
          </section>
        )}
        <section className="grid gap-6 lg:grid-cols-2">
          <CodeViewer algorithm={algorithm} step={step} />
          <ExecutionSteps
            steps={steps}
            currentStep={currentStep}
            onStepClick={(index) => {
              setCurrentStep(index);
              setIsPlaying(false);
            }}
          />
        </section>
        <ComplexitySummary algorithm={algorithm} />
      </div>
    </div>
  );
}
