import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { algorithms } from "../src/data/algorithms.js";
import { educationalSource } from "../src/data/educationalCode.js";

const compiler = process.env.CXX ?? "g++";
if (spawnSync(compiler, ["--version"], { encoding: "utf8" }).error) {
  console.error(
    "C++ compilation unverified: g++ was not found. Install a compiler or set CXX.",
  );
  process.exit(1);
}
const directory = resolve(".cache/cpp");
mkdirSync(directory, { recursive: true });
const exercises = {
  "bubble-sort": "int a[]={3,1,2};bubbleSort(a,3);assert(is_sorted(a,a+3));",
  "selection-sort":
    "int a[]={3,1,2};selectionSort(a,3);assert(is_sorted(a,a+3));",
  "insertion-sort":
    "int a[]={3,1,2};insertionSort(a,3);assert(is_sorted(a,a+3));",
  "merge-sort":
    "vector<int>a={3,1,2};mergeSort(a);assert(is_sorted(a.begin(),a.end()));",
  "quick-sort": "int a[]={3,1,2};quickSort(a,0,2);assert(is_sorted(a,a+3));",
  "heap-sort": "int a[]={3,1,2};heapSort(a,3);assert(is_sorted(a,a+3));",
  "shell-sort": "int a[]={3,1,2};shellSort(a,3);assert(is_sorted(a,a+3));",
  "counting-sort":
    "int a[]={3,1,2};countingSort(a,3);assert(is_sorted(a,a+3));",
  "radix-sort": "int a[]={3,1,2};radixSort(a,3);assert(is_sorted(a,a+3));",
  "linear-search": "int a[]={3,1,2};assert(linearSearch(a,3,1)==1);",
  "binary-search": "int a[]={1,2,3};assert(binarySearch(a,3,2)==1);",
  avl: "Node*r=nullptr;for(int v:{21,10,7,31,12,70,58,37,26,93,33})r=insertAVL(r,v);function<int(Node*)>check=[&](Node*n){if(!n)return 0;int l=check(n->left),rr=check(n->right);assert(abs(l-rr)<=1);assert(n->height==1+max(l,rr));return n->height;};check(r);",
  "n-queens":
    "assert(solveQueens(4).size()==2);assert(solveQueens(5).size()==10);assert(solveQueens(6).size()==4);",
  "string-matching": 'assert((findMatches("AAAA","AA")==vector<int>{0,1,2}));',
  "rabin-karp": 'assert((rabinKarp("AAAA","AA")==vector<int>{0,1,2}));',
  "fractional-knapsack":
    'assert(abs(fractionalKnapsack({{"A",10,60,0},{"B",20,100,1},{"C",30,120,2}},50)-240)<1e-9);',
  "job-scheduling":
    'assert(scheduleJobs({{"A",2,100},{"B",1,19},{"C",2,27},{"D",1,25},{"E",3,15}}).second==142);',
  "bellman-ford": "auto d=bellmanFord(3,{{0,1,4},{1,2,-2}},0);assert(d[2]==2);",
  "floyd-warshall":
    "double inf=numeric_limits<double>::infinity();auto d=floydWarshall({{0,3,inf},{inf,0,-1},{inf,inf,0}});assert(d[0][2]==2);",
  "zero-one-knapsack":
    "assert(knapsack({1,3,4,5},{1,4,5,7},7)==9);assert(knapsack({10,20,30},{60,100,120},50)==220);assert(knapsack({5},{10},4)==0);",
  lcs: 'assert(lcs("ABCBDAB","BDCABA")==4);assert(lcs("","A")==0);',
  "edit-distance":
    'assert(editDistance("kitten","sitting")==3);assert(editDistance("","abc")==3);assert(editDistance("same","same")==0);',
  lis: "assert(lis({10,9,2,5,3,7,101,18})==4);assert(lis({})==0);assert(lis({5,5,5})==1);",
  kmp: 'assert((kmp("AAAA","AA")==vector<int>{0,1,2}));assert((kmp("ABABDABABABC","ABABC")==vector<int>{7}));assert(kmp("AB","C").empty());',
  "topological-sort":
    "auto r=topologicalSort(4,{{0,1,1},{0,2,1},{1,3,1},{2,3,1}});assert((r.first==vector<int>{0,1,2,3}));assert(r.second);auto c=topologicalSort(3,{{0,1,1},{1,2,1},{2,1,1}});assert(!c.second);assert((c.first==vector<int>{0}));",
  astar:
    "vector<Point> p={{0,0},{100,0},{200,0},{100,100}};auto r=aStar(4,{{0,1,2},{1,2,2},{0,3,3},{3,2,3}},p,0,2);assert(abs(r.first-4)<1e-9);assert((r.second==vector<int>{0,1,2}));auto u=aStar(4,{{0,1,2}},p,0,2);assert(!isfinite(u.first));assert(u.second.empty());",
  trie: 'Trie t;for(string w:{"car","card","care","cat"})t.insert(w);assert(t.search("car")&&t.search("card")&&!t.search("ca"));assert(t.startsWith("ca")&&!t.startsWith("do"));assert(t.erase("card"));assert(!t.search("card")&&t.search("car")&&t.search("care"));assert(!t.erase("card"));assert(t.erase("car"));assert(t.search("care")&&t.startsWith("car"));assert(!t.erase("ca"));',
  "red-black-tree":
    "RedBlackTree t;for(int v:{41,38,31,12,19,8,50,60,70,1,2,3,4,5,6,45,44,43,42})t.insert(v);auto bh=[&](auto&& self,RBNode*n)->int{if(!n)return 1;if(n->color==RED){assert(!n->left||n->left->color==BLACK);assert(!n->right||n->right->color==BLACK);}int l=self(self,n->left),r=self(self,n->right);assert(l==r);return l+(n->color==BLACK?1:0);};assert(t.root->color==BLACK);bh(bh,t.root);assert(t.search(19)&&!t.search(99));for(int v:{8,41,1,60,38,12,5})assert(t.erase(v));assert(!t.erase(8));assert(!t.search(8)&&t.search(70));assert(t.root->color==BLACK);bh(bh,t.root);",
  huffman:
    'string t="apple pie";auto c=huffman(t);assert(encode(t,c).size()==22);',
  "hashing-linear-probing":
    "int t[M];fill(t,t+M,-1);for(int k:{43,135,72,23})assert(insert(t,k));assert(t[3]==43&&t[4]==23);",
  "stack-linked-list":
    "LinkedStack s;for(int v:{1,2,3})s.push(v);assert(s.peek()==3&&s.size()==3);assert(s.pop()==3);assert(s.pop()==2);s.push(9);assert(s.pop()==9);assert(s.pop()==1);assert(s.empty());bool threw=false;try{s.pop();}catch(const underflow_error&){threw=true;}assert(threw);",
};
let verified = 0;
for (const algorithm of algorithms) {
  const source = educationalSource(algorithm).code;
  const file = resolve(directory, algorithm.slug + ".cpp"),
    binary = resolve(
      directory,
      algorithm.slug + (process.platform === "win32" ? ".exe" : ""),
    );
  writeFileSync(
    file,
    source +
      "\nint main(){" +
      (exercises[algorithm.slug] ?? "return 0;") +
      "}\n",
  );
  const compilation = spawnSync(compiler, ["-std=c++17", file, "-o", binary], {
    encoding: "utf8",
    timeout: 30000,
  });
  if (compilation.error || compilation.status !== 0) {
    console.error(algorithm.slug, compilation.stderr ?? compilation.error);
    process.exit(1);
  }
  const execution = spawnSync(binary, [], { encoding: "utf8", timeout: 5000 });
  if (execution.error || execution.status !== 0) {
    console.error(algorithm.slug, execution.stderr ?? execution.error);
    process.exit(1);
  }
  verified++;
}
console.log(
  `${verified} C++ sources compiled and executed; ${Object.keys(exercises).length} include result assertions.`,
);
