import { complexityBySlug } from "./complexities.js";
import { capabilities } from "./capabilities.js";
import { hashMethods } from "../logic/hashingSimulation.js";
import { sourceOverrides } from "./educationalCode.js";
export const categories = [
  {
    name: "Sorting",
    path: "/sorting",
    algorithms: [
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "heap-sort",
      "shell-sort",
      "counting-sort",
      "radix-sort",
    ],
  },
  {
    name: "Searching",
    path: "/searching",
    algorithms: [
      "linear-search",
      "binary-search",
      "hashing-linear-probing",
      "hashing-quadratic-probing",
      "hashing-double-hashing",
      "hashing-chaining",
      "hash-functions",
    ],
  },
  {
    name: "Linked List",
    path: "/linked-list",
    algorithms: [
      "singly-linked-list",
      "doubly-linked-list",
      "circular-linked-list",
    ],
  },
  {
    name: "Stack",
    path: "/stack",
    algorithms: ["stack-array", "stack-linked-list"],
  },
  {
    name: "Queue",
    path: "/queue",
    algorithms: [
      "linear-queue",
      "circular-queue",
      "priority-queue",
      "queue-using-stacks",
    ],
  },
  {
    name: "Trees",
    path: "/trees",
    algorithms: [
      "binary-tree",
      "bst",
      "avl",
      "tree-traversal",
      "max-heap",
      "trie",
      "red-black-tree",
    ],
  },
  {
    name: "Graphs",
    path: "/graph",
    algorithms: [
      "bfs",
      "dfs",
      "dijkstra",
      "prim",
      "kruskal",
      "bellman-ford",
      "topological-sort",
      "astar",
    ],
  },
  {
    name: "Greedy",
    path: "/greedy",
    algorithms: ["fractional-knapsack", "job-scheduling", "huffman"],
  },
  {
    name: "Dynamic Programming",
    path: "/dp",
    algorithms: [
      "floyd-warshall",
      "zero-one-knapsack",
      "lcs",
      "edit-distance",
      "lis",
    ],
  },
  {
    name: "Backtracking",
    path: "/backtracking",
    algorithms: ["n-queens", "graph-coloring"],
  },
  {
    name: "String Matching",
    path: "/string-matching",
    algorithms: ["string-matching", "rabin-karp", "kmp"],
  },
];

const queueUsingStacksCode = `#include <iostream>
#include <stack>
using namespace std;

class Queue {
    stack<int> s1, s2;

public:
    void enqueue(int x) {
        if(s1.size()+s2.size()>=6) throw length_error("Queue full");
        s1.push(x);
    }

    int dequeue() {
        if (s1.empty() && s2.empty()) {
            cout << "Queue is empty\\n";
            return -1;
        }

        if (s2.empty()) {
            while (!s1.empty()) {
                s2.push(s1.top());
                s1.pop();
            }
        }

        int x = s2.top();
        s2.pop();
        return x;
    }
};`;

const circularQueueCode = `#include <iostream>
#define MAX 10

class CircularQueue {
    int front, rear;
    int arr[MAX];

public:
    CircularQueue() {
        front = -1;
        rear = -1;
    }

    bool isFull() {
        return (front == 0 && rear == MAX - 1) || (front == rear + 1);
    }

    bool isEmpty() {
        return (front == -1);
    }

    void enqueue(int item) {
        if (isFull())
            return;
            
        if (front == -1) 
            front = 0;
            
        rear = (rear + 1) % MAX;
        arr[rear] = item;
    }

    int dequeue() {
        if (isEmpty())
            return -1;
            
        int item = arr[front];
        
        if (front == rear) {
            front = -1;
            rear = -1;
        } else {
            front = (front + 1) % MAX;
        }
        
        return item;
    }

    int getFront() {
        if (isEmpty()) return -1;
        return arr[front];
    }
    
    int getRear() {
        if (isEmpty()) return -1;
        return arr[rear];
    }
};`;

const bubbleCode = `void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                // swap
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp; swapped = true;
            }
        }
        if (!swapped) break;
    }
}`;

const selectionCode = `void selectionSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int minIdx = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[minIdx]) {
                minIdx = j;
            }
        }
        if (minIdx != i) {
            int temp = arr[i];
            arr[i] = arr[minIdx];
            arr[minIdx] = temp;
        }
    }
}`;

const insertionCode = `void insertionSort(int arr[], int n) {
    for (int i = 1; i < n; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j = j - 1;
        }
        arr[j + 1] = key;
    }
}`;

const quickCode = `int partition(int arr[], int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) {
            i++;
            int temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
    }
    int temp = arr[i + 1];
    arr[i + 1] = arr[high];
    arr[high] = temp;
    return i + 1;
}

void quickSort(int arr[], int low, int high) {
    if (low < high) {
        int pi = partition(arr, low, high);
        quickSort(arr, low, pi - 1);
        quickSort(arr, pi + 1, high);
    }
}`;

const heapCode = `void heapify(int arr[], int n, int i) {
    int largest = i;
    int l = 2 * i + 1;
    int r = 2 * i + 2;
    if (l < n && arr[l] > arr[largest]) largest = l;
    if (r < n && arr[r] > arr[largest]) largest = r;
    if (largest != i) {
        int temp = arr[i];
        arr[i] = arr[largest];
        arr[largest] = temp;
        heapify(arr, n, largest);
    }
}

void heapSort(int arr[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--) {
        heapify(arr, n, i);
    }
    for (int i = n - 1; i > 0; i--) {
        int temp = arr[0];
        arr[0] = arr[i];
        arr[i] = temp;
        heapify(arr, i, 0);
    }
}`;

const shellCode = `void shellSort(int arr[], int n) {
    for (int gap = n / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < n; i++) {
            int temp = arr[i];
            int j = i;
            while (j >= gap && arr[j - gap] > temp) {
                arr[j] = arr[j - gap];
                j -= gap;
            }
            arr[j] = temp;
        }
    }
}`;

const countingCode = `void countingSort(int arr[], int n) {
    if (n <= 1) return;
    int max = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] > max) max = arr[i];
    }
    int* count = new int[max + 1]{0};
    for (int i = 0; i < n; i++) count[arr[i]]++;
    for (int i = 1; i <= max; i++) count[i] += count[i - 1];
    
    int* output = new int[n];
    for (int i = n - 1; i >= 0; i--) {
        output[count[arr[i]] - 1] = arr[i];
        count[arr[i]]--;
    }
    for (int i = 0; i < n; i++) arr[i] = output[i];
    
    delete[] count;
    delete[] output;
}`;

const radixCode = `void countByDigit(int arr[], int n, int exp) {
    int* output = new int[n];
    int count[10] = {0};
    for (int i = 0; i < n; i++) count[(arr[i] / exp) % 10]++;
    for (int i = 1; i < 10; i++) count[i] += count[i - 1];
    for (int i = n - 1; i >= 0; i--) {
        int digit = (arr[i] / exp) % 10;
        output[count[digit] - 1] = arr[i];
        count[digit]--;
    }
    for (int i = 0; i < n; i++) arr[i] = output[i];
    delete[] output;
}

void radixSort(int arr[], int n) {
    if (n <= 1) return;
    int max = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] > max) max = arr[i];
    }
    for (int exp = 1; max / exp > 0; exp *= 10) {
        countByDigit(arr, n, exp);
    }
}`;

const linearCode = `int linearSearch(int arr[], int n, int target) {
    for (int i = 0; i < n; i++) {
        if (arr[i] == target) {
            return i;
        }
    }
    return -1;
}`;

const binaryCode = `int binarySearch(int arr[], int n, int target) {
    int left = 0;
    int right = n - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }
    return -1;
}`;

const baseInfo = {
  advantages: [
    "Easy to understand",
    "Excellent for classroom demonstrations",
    "Makes state changes visible",
  ],
  disadvantages: [
    "Not always optimal for large input",
    "Performance depends on data shape",
    "Requires careful implementation",
  ],
  applications: [
    "Interview preparation",
    "Compiler and system design foundations",
    "Problem solving",
    "Academic labs",
  ],
  flowchart: [
    "Start",
    "Read input",
    "Initialize pointers",
    "Compare or process values",
    "Update state",
    "Finish",
  ],
  pseudocode: [
    "Initialize required variables",
    "Repeat until the structure is processed",
    "Compare active values",
    "Move, swap, visit, or mark items",
    "Return the final result",
  ],
};

const makeAlgorithm = ({
  slug,
  title,
  category,
  description,
  code,
  type = "concept",
  language,
  comingSoon = false,
}) => ({
  slug,
  title,
  category,
  description,
  type,
  comingSoon: comingSoon || !capabilities[slug],
  complexities: complexityBySlug[slug],
  code: sourceOverrides[slug] || code || "",
  language: language || "cpp",
  introduction: `${title} is a core ${category.toLowerCase()} concept used to teach how data moves, gets compared, and reaches a final organized state.`,
  working: `The visualization tracks the active indices, completed region, and current explanation so each decision in ${title} can be followed step by step.`,
  ...baseInfo,
});

export const algorithms = [
  makeAlgorithm({
    slug: "bubble-sort",
    title: "Bubble Sort",
    category: "Sorting",
    description:
      "Repeatedly compares adjacent values and swaps them until the largest values settle at the end.",
    code: bubbleCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "selection-sort",
    title: "Selection Sort",
    category: "Sorting",
    description:
      "Selects the minimum value from the unsorted part and places it in order.",
    code: selectionCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "insertion-sort",
    title: "Insertion Sort",
    category: "Sorting",
    description:
      "Builds a sorted section by inserting each value into its correct position.",
    code: insertionCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "merge-sort",
    title: "Merge Sort",
    category: "Sorting",
    description:
      "Divides the array into halves, sorts them, and merges the sorted halves.",
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "quick-sort",
    title: "Quick Sort",
    category: "Sorting",
    description:
      "Partitions around a pivot and recursively sorts the two partitions.",
    code: quickCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "heap-sort",
    title: "Heap Sort",
    category: "Sorting",
    description: "Uses a binary heap to repeatedly extract the maximum value.",
    code: heapCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "shell-sort",
    title: "Shell Sort",
    category: "Sorting",
    description:
      "Improves insertion sort by comparing elements across shrinking gaps.",
    code: shellCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "counting-sort",
    title: "Counting Sort",
    category: "Sorting",
    description:
      "Counts occurrences of each value and reconstructs the sorted array.",
    code: countingCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "radix-sort",
    title: "Radix Sort",
    category: "Sorting",
    description: "Sorts numbers digit by digit using stable counting passes.",
    code: radixCode,
    type: "sorting",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "linear-search",
    title: "Linear Search",
    category: "Searching",
    description:
      "Checks each array element until the target is found or the array ends.",
    code: linearCode,
    type: "searching",
  }),
  makeAlgorithm({
    slug: "binary-search",
    title: "Binary Search",
    category: "Searching",
    description:
      "Searches a sorted array by repeatedly halving the active range.",
    code: binaryCode,
    type: "searching",
  }),
  makeAlgorithm({
    slug: "singly-linked-list",
    title: "Singly Linked List",
    category: "Linked List",
    description:
      "A chain of nodes where each node stores data and a pointer to the next node. Supports insert, delete, search, and traverse.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "doubly-linked-list",
    title: "Doubly Linked List",
    category: "Linked List",
    description:
      "Nodes connect forward and backward for two-way traversal. HEAD and TAIL pointers enable O(1) head and tail operations.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "circular-linked-list",
    title: "Circular Linked List",
    category: "Linked List",
    description:
      "The final node's NEXT points back to HEAD, forming a ring. Enables seamless circular traversal without a null check.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "stack-array",
    title: "Stack Array Implementation",
    category: "Stack",
    description:
      "Uses last-in, first-out operations with an array and a top pointer.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "linear-queue",
    title: "Linear Queue",
    category: "Queue",
    description:
      "Processes items in first-in, first-out order using front and rear pointers.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "circular-queue",
    title: "Circular Queue",
    category: "Queue",
    description:
      "Reuses array positions by wrapping front and rear around the array.",
    code: circularQueueCode,
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "priority-queue",
    title: "Priority Queue",
    category: "Queue",
    description:
      "Removes elements based on priority rather than arrival order.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "queue-using-stacks",
    title: "Queue using 2 Stacks",
    category: "Queue",
    description:
      "A queue can be implemented using two stacks. Stack 1 is used for enqueuing items, while Stack 2 is used for dequeuing.",
    code: queueUsingStacksCode,
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "binary-tree",
    title: "Binary Tree (BST construction)",
    category: "Trees",
    description:
      "Construct a binary tree using the BST insertion rule: smaller values left, equal or larger values right.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "bst",
    title: "Binary Search Tree",
    category: "Trees",
    description:
      "A binary tree that keeps smaller values left and larger values right.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "avl",
    title: "AVL Tree",
    category: "Trees",
    description:
      "A self-balancing BST that rotates nodes to maintain logarithmic height.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "tree-traversal",
    title: "Tree Traversal",
    category: "Trees",
    description:
      "Visits tree nodes in preorder, inorder, postorder, or level order.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "max-heap",
    title: "Max Heap",
    category: "Trees",
    description:
      "A complete binary tree where each parent node is greater than its children.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "bfs",
    title: "Breadth First Search",
    category: "Graphs",
    description: "Explores graph nodes level by level using a queue.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "dfs",
    title: "Depth First Search",
    category: "Graphs",
    description:
      "Explores as far as possible along each branch before backtracking.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "dijkstra",
    title: "Dijkstra Algorithm",
    category: "Graphs",
    description:
      "Finds shortest paths from a source in a graph with non-negative weights.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "prim",
    title: "Prim Algorithm",
    category: "Graphs",
    description:
      "Builds a minimum spanning tree by growing from the cheapest connected edge.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "kruskal",
    title: "Kruskal Algorithm",
    category: "Graphs",
    description:
      "Builds a minimum spanning tree by adding safe edges in sorted order.",
    type: "concept",
    language: "cpp",
  }),

  // Dedicated simulations with verified builders and source anchors.
  makeAlgorithm({
    slug: "fractional-knapsack",
    title: "Fractional Knapsack Problem",
    category: "Greedy",
    description:
      "Fills a knapsack with fractional items to maximize total value.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "job-scheduling",
    title: "Job Scheduling Problem",
    category: "Greedy",
    description: "Schedules jobs to maximize profit considering deadlines.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "n-queens",
    title: "N-Queens Problem",
    category: "Backtracking",
    description:
      "Places N queens on an NxN chessboard so that no two attack each other.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "graph-coloring",
    title: "Graph Coloring Problem",
    category: "Backtracking",
    description:
      "Assigns colors to vertices of a graph so that no two adjacent vertices share the same color. It searches valid colorings with explicit solution, step and time budgets.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "bellman-ford",
    title: "Bellman-Ford Algorithm",
    category: "Graphs",
    description:
      "Computes shortest paths from a single source vertex to all other vertices.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "floyd-warshall",
    title: "Floyd-Warshall Algorithm",
    category: "Dynamic Programming",
    description:
      "Finds shortest paths in a directed weighted graph with positive or negative edge weights.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "string-matching",
    title: "String Matching Algorithms",
    category: "String Matching",
    description:
      "Naive ASCII matching checks every starting position, including overlapping matches and empty-pattern boundaries.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "rabin-karp",
    title: "Rabin-Karp Algorithm",
    category: "String Matching",
    description:
      "Uses a rolling hash and character verification to find every occurrence of one ASCII pattern, including overlaps.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "zero-one-knapsack",
    title: "0/1 Knapsack",
    category: "Dynamic Programming",
    description:
      "Chooses whole items to maximize value within a weight limit by filling a table of best values for every item prefix and capacity.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "lcs",
    title: "Longest Common Subsequence",
    category: "Dynamic Programming",
    description:
      "Finds the longest sequence of characters appearing in the same order in two strings, using a table of prefix results.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "edit-distance",
    title: "Edit Distance (Levenshtein)",
    category: "Dynamic Programming",
    description:
      "Counts the fewest single-character insertions, deletions and replacements needed to turn one string into another.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "lis",
    title: "Longest Increasing Subsequence",
    category: "Dynamic Programming",
    description:
      "Finds the longest strictly increasing subsequence with the quadratic DP that extends the best chain ending before each element.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "kmp",
    title: "Knuth-Morris-Pratt (KMP)",
    category: "String Matching",
    description:
      "Finds every occurrence of a pattern, including overlaps, by precomputing a failure (LPS) table so the text is never re-read.",
    comingSoon: false,
  }),
  makeAlgorithm({
    slug: "topological-sort",
    title: "Topological Sort (Kahn)",
    category: "Graphs",
    description:
      "Orders the nodes of a directed acyclic graph so every edge points forward, using an in-degree queue, and reports cycles.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "astar",
    title: "A* Search",
    category: "Graphs",
    description:
      "Finds a shortest path by expanding the open node with the lowest f = g + h, guided by a straight-line heuristic.",
    type: "concept",
    language: "cpp",
  }),
  ...Object.values(hashMethods).map(({ slug, title, idea }) =>
    makeAlgorithm({ slug, title, category: "Searching", description: idea }),
  ),
  makeAlgorithm({
    slug: "huffman",
    title: "Huffman Coding",
    category: "Greedy",
    description:
      "Builds a binary tree by repeatedly joining the two smallest weights, giving common characters shorter codes.",
  }),
  makeAlgorithm({
    slug: "trie",
    title: "Trie (Prefix Tree)",
    category: "Trees",
    description:
      "Stores words along letter-labelled edges so insert, search, prefix checks and delete follow one path per word.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "red-black-tree",
    title: "Red-Black Tree",
    category: "Trees",
    description:
      "A self-balancing BST that colors nodes red or black and uses recoloring and rotations to keep height logarithmic.",
    type: "concept",
    language: "cpp",
  }),
  makeAlgorithm({
    slug: "stack-linked-list",
    title: "Stack Linked List Implementation",
    category: "Stack",
    description:
      "Implements a last-in, first-out stack with a singly linked list whose head is the top.",
    type: "concept",
    language: "cpp",
  }),
];

export const algorithmMap = Object.fromEntries(
  algorithms.map((algorithm) => [algorithm.slug, algorithm]),
);
