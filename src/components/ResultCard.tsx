import { useState, useEffect } from 'react';
import { ExternalLink } from 'lucide-react';

interface CircularProgressProps {
  percentage: number;
  size?: number;
}

const CircularProgress = ({ percentage, size = 120 }: CircularProgressProps) => {
  const [animatedPercentage, setAnimatedPercentage] = useState(0);
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (animatedPercentage / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPercentage(percentage);
    }, 100);
    return () => clearTimeout(timer);
  }, [percentage]);

  const getColor = () => {
    if (animatedPercentage >= 80) return '#10b981';
    if (animatedPercentage >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth="8"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={getColor()}
          strokeWidth="8"
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 1s ease-in-out, stroke 0.3s ease',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold" style={{ color: getColor() }}>
            {Math.round(animatedPercentage)}%
          </div>
          <div className="text-xs text-gray-500">Truthful</div>
        </div>
      </div>
    </div>
  );
};

interface Highlight {
  start: number;
  end: number;
  type: string;
}

interface HighlightedTextProps {
  text: string;
  highlights: Highlight[];
}

const HighlightedText = ({ text, highlights }: HighlightedTextProps) => {
  if (!highlights || highlights.length === 0) {
    return <span>{text}</span>;
  }

  const sortedHighlights = [...highlights].sort((a) => a.start - a.start);
  const parts: JSX.Element[] = [];
  let lastIndex = 0;

  sortedHighlights.forEach((highlight, idx) => {
    if (highlight.start > lastIndex) {
      parts.push(<span key={`text-${idx}`}>{text.substring(lastIndex, highlight.start)}</span>);
    }

    const className =
      highlight.type === 'factual' ? 'highlight-factual' : 'highlight-nonfactual';
    parts.push(
      <span key={`highlight-${idx}`} className={className}>
        {text.substring(highlight.start, highlight.end)}
      </span>
    );

    lastIndex = highlight.end;
  });

  if (lastIndex < text.length) {
    parts.push(<span key="text-end">{text.substring(lastIndex)}</span>);
  }

  return <>{parts}</>;
};

interface Source {
  url: string;
  title?: string;
  description?: string;
}

interface ResultCardProps {
  result: {
    factuality_score: number;
    classification: string;
    explanation: string;
    sources: Array<string | Source>;
    answer: string;
    highlights: Highlight[];
  };
}

const ResultCard = ({ result }: ResultCardProps) => {
  const { factuality_score, classification, explanation, sources, answer, highlights } = result;

  const getClassificationBadge = () => {
    const isFactual = classification?.toLowerCase().includes('factual') || factuality_score >= 70;
    return (
      <div
        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          isFactual ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}
      >
        <span className="mr-1">{isFactual ? '✅' : '❌'}</span>
        {classification || (isFactual ? 'Factual' : 'Contains Hallucinations')}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Truthfulness Analysis</h3>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <CircularProgress percentage={factuality_score || 0} />
          </div>
          <div className="flex-1 pl-6">
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600">Classification:</span>
                <div className="mt-1">{getClassificationBadge()}</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Confidence Score:</span>
                <div className="text-2xl font-bold text-gray-900">{factuality_score || 0}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Analyzed Response</h3>
        <div className="prose max-w-none">
          <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-blue-500">
            <HighlightedText text={answer} highlights={highlights} />
          </div>
        </div>
        <div className="mt-4 flex space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-200 rounded"></div>
            <span className="text-gray-600">Factual Information</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-b-2 border-red-500 bg-red-50"></div>
            <span className="text-gray-600">Potential Hallucinations</span>
          </div>
        </div>
      </div>

      {explanation && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">AI Analysis Explanation</h3>
          <div className="prose max-w-none text-gray-700">
            <p>{explanation}</p>
          </div>
        </div>
      )}

      {sources && sources.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Verification Sources</h3>
          <div className="space-y-3">
            {sources.map((source, index) => {
              const isStringSource = typeof source === 'string';
              const url = isStringSource ? source : source.url;
              const title = isStringSource ? undefined : source.title;
              const description = isStringSource ? undefined : source.description;

              return (
                <div
                  key={index}
                  className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                >
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                  </div>
                  <div className="flex-1">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 hover:underline font-medium break-all"
                    >
                      {title || url}
                    </a>
                    {description && <p className="text-sm text-gray-600 mt-1">{description}</p>}
                  </div>
                  <ExternalLink className="w-4 h-4 text-gray-400 flex-shrink-0" />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultCard;
