import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Braces,
  ChevronDown,
  GitFork,
  Layers,
  Link2,
  Network,
  RefreshCw,
  Route,
  Search,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { algorithmMap, categories } from "../data/algorithms.js";
import "../styles/topic-directory.css";

const topicPresentation = {
  Sorting: { label: "Sorting", icon: ArrowUpDown },
  Searching: { label: "Searching", icon: Search },
  "Linked List": { label: "Linked lists", icon: Link2 },
  Stack: { label: "Stacks", icon: Layers },
  Queue: { label: "Queues", icon: RefreshCw },
  Trees: { label: "Trees & heaps", icon: GitFork },
  Graphs: { label: "Graph algorithms", icon: Network },
  Greedy: { label: "Greedy algorithms", icon: Target },
  "Dynamic Programming": { label: "Dynamic programming", icon: Braces },
  Backtracking: { label: "Backtracking", icon: Route },
  "String Matching": { label: "String matching", icon: Braces },
};

const topics = categories.map((category) => ({
  ...category,
  ...topicPresentation[category.name],
  entries: category.algorithms
    .map((slug) => algorithmMap[slug])
    .filter((entry) => !entry.comingSoon),
}));
const splitAt = Math.ceil(topics.length / 2);
const columns = [topics.slice(0, splitAt), topics.slice(splitAt)];
const total = topics.reduce((count, topic) => count + topic.entries.length, 0);

export default function TopicDirectory() {
  return (
    <section
      id="topic-directory"
      className="neo-panel topic-directory"
      aria-labelledby="topic-directory-heading"
    >
      <div className="topic-directory-intro">
        <span className="muted-label">Continue exploring</span>
        <h2 id="topic-directory-heading">
          Find your next
          <br />
          <span>topic.</span>
        </h2>
        <p>
          Explore data structures and algorithms at your own pace. Every
          visualization includes step-by-step playback, C++ code, and complexity
          notes.
        </p>
        <div
          className="topic-directory-stats"
          aria-label={`${topics.length} topics and ${total} visualizations`}
        >
          <span>
            <strong>{String(topics.length).padStart(2, "0")}</strong> topics
          </span>
          <span>
            <strong>{total}</strong> visualizations
          </span>
        </div>
        <Link to="/guide" className="topic-directory-guide">
          <BookOpen size={19} aria-hidden="true" />
          <span>
            <strong>First time here?</strong>
            <span>Take the quick-start guide</span>
          </span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <nav
        aria-label="All data structure and algorithm visualizations"
        className="topic-directory-nav"
      >
        <div className="topic-directory-nav-heading">
          <h3>The complete library</h3>
          <span>Choose a topic to explore</span>
        </div>
        <div className="topic-directory-columns">
          {columns.map((column, index) => (
            <div className="topic-directory-column" key={index}>
              {column.map(({ name, label, icon: Icon, entries }) => (
                <details className="topic-directory-group" key={name}>
                  <summary>
                    <span className="topic-directory-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="topic-directory-topic">
                      <span>{label}</span>
                      <small>
                        {entries.length}{" "}
                        {entries.length === 1
                          ? "visualization"
                          : "visualizations"}
                      </small>
                    </span>
                    <ChevronDown
                      size={16}
                      className="topic-directory-chevron"
                      aria-hidden="true"
                    />
                  </summary>
                  <ul>
                    {entries.map((entry) => (
                      <li key={entry.slug}>
                        <Link to={`/algorithm/${entry.slug}`}>
                          <span>{entry.title}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          ))}
        </div>
      </nav>
    </section>
  );
}
