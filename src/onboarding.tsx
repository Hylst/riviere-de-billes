import React, { useState } from 'react';
import { TUTORIAL_STEPS } from './constants';

interface OnboardingProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete, onSkip }) => {
  const [step, setStep] = useState(0);
  const currentStep = TUTORIAL_STEPS[step];
  const isLast = step === TUTORIAL_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep(step + 1);
    }
  };

  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="max-w-3xl w-full bg-gradient-to-br from-[#1a1a3e] to-[#0a0a1e] rounded-2xl border-2 border-purple-500/40 shadow-2xl overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-900/60 to-blue-900/60 p-4 border-b border-purple-500/30">
          <div className="flex justify-between items-center">
            <h2 className="text-yellow-400 text-2xl font-['Russo_One']">Bienvenue, Gardien du Temple</h2>
            <span className="text-white/50 font-['Orbitron'] text-sm">
              Étape {step + 1}/{TUTORIAL_STEPS.length}
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-3 h-2 bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-yellow-400 transition-all duration-300"
              style={{ width: `${((step + 1) / TUTORIAL_STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            {/* Image */}
            <div className="w-full md:w-1/2 relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-yellow-500/20 rounded-xl blur-md group-hover:blur-lg transition-all" />
              <img
                src={currentStep.image}
                alt={currentStep.title}
                className="relative w-full h-56 md:h-64 object-cover rounded-xl border-2 border-purple-500/30 shadow-lg"
              />
            </div>

            {/* Text */}
            <div className="w-full md:w-1/2 text-center md:text-left">
              <h3 className="text-white text-xl md:text-2xl font-['Russo_One'] mb-4">
                {currentStep.title}
              </h3>
              <p className="text-purple-200/80 text-base md:text-lg font-['Orbitron'] leading-relaxed">
                {currentStep.description}
              </p>

              {/* Tip box on some steps */}
              {step === 1 && (
                <div className="mt-4 p-3 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-200 text-sm font-['Orbitron']">
                    💡 Astuce: Utilisez les flèches du clavier pour viser avec précision!
                  </p>
                </div>
              )}
              {step === 2 && (
                <div className="mt-4 p-3 bg-green-900/30 border border-green-500/30 rounded-lg">
                  <p className="text-green-200 text-sm font-['Orbitron']">
                    💡 Astuce: Plus vos combos sont grands, plus les power-ups apparaissent!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-black/30 border-t border-purple-500/20 flex flex-wrap justify-between items-center gap-3">
          <button
            onClick={onSkip}
            className="px-4 py-2 text-white/50 hover:text-white font-['Orbitron'] text-sm transition-colors"
          >
            Passer le tutoriel
          </button>

          <div className="flex gap-3">
            {step > 0 && (
              <button
                onClick={handlePrev}
                className="px-5 py-2.5 bg-purple-900/50 hover:bg-purple-800/70 text-white rounded-lg border border-purple-600 transition-all font-['Orbitron'] text-sm"
              >
                Précédent
              </button>
            )}
            <button
              onClick={handleNext}
              className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-400 hover:from-green-500 hover:to-green-300 text-black font-bold rounded-lg shadow-lg shadow-green-500/30 transition-all font-['Orbitron'] text-sm animate-pulse-soft"
            >
              {isLast ? 'Commencer l\'aventure!' : 'Suivant'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
