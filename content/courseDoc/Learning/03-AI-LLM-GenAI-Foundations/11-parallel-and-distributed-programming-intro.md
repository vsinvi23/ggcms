# Parallel and distributed programming: CUDA, MPI and OpenMP

## Why it matters
Training and serving ML models is compute bound. The notes list three standard tools for parallel work: CUDA for GPUs, MPI for message passing between processes (often across machines) and OpenMP for shared-memory threads. Knowing which fits which problem is a common systems-interview topic. The notes contain only the three names and reference links, so the explanations here are [added background].

## Core ideas
- **Parallel computing**: several computations run at the same time on one machine (cores, GPU).
- **Distributed computing**: work spread across machines that communicate over a network.
- **Shared memory** model: threads see the same memory (OpenMP). **Distributed memory** model: each process has its own memory and exchanges messages (MPI).
- **OpenMP**: compiler directives (`#pragma omp ...`) that parallelise loops and regions with threads on one node.
- **MPI (Message Passing Interface)**: a standard API for processes to send and receive messages and run collective operations (broadcast, scatter, gather, reduce). Implementations include Open MPI and MPICH.
- **CUDA**: NVIDIA's platform for programming GPUs. Code is written as **kernels** executed by many lightweight threads organised in blocks and grids.
- **Data parallelism**: same operation on different data slices. **Task parallelism**: different tasks at once.
- **Amdahl's law**: the speed-up limit is set by the serial fraction. With parallel fraction p on n workers, speed-up = 1 / ((1 - p) + p / n).

## How it works
| Tool | Memory model | Scale | Typical use |
|---|---|---|---|
| OpenMP | shared | cores in one machine | parallel loops in C, C++, Fortran |
| MPI | distributed | cluster, thousands of processes | HPC simulations, distributed training back ends |
| CUDA | GPU device memory | one or more GPUs | matrix maths, deep learning |

Workflow for MPI: launch N processes with `mpirun`; each learns its `rank` and the `size`; split data by rank; combine with a reduce. ML frameworks use these ideas internally: GPU kernels for tensor ops, and NCCL (NVIDIA's collective library, [added background]) for all-reduce of gradients in multi-GPU training.

```mermaid
flowchart LR
  D[Data] --> S[Split by rank]
  S --> P0[Process 0]
  S --> P1[Process 1]
  S --> P2[Process 2]
  P0 --> R[Reduce / gather]
  P1 --> R
  P2 --> R
```

## Example
OpenMP, sum of an array (compile with `gcc -fopenmp sum.c`):

```c
#include <stdio.h>
int main(void) {
    long n = 1000000, sum = 0;
    #pragma omp parallel for reduction(+:sum)
    for (long i = 1; i <= n; i++) sum += i;
    printf("%ld\n", sum);   /* 500000500000 */
    return 0;
}
```

MPI with the `mpi4py` package (run `mpirun -n 4 python sum.py`):

```python
from mpi4py import MPI
comm = MPI.COMM_WORLD
rank, size = comm.Get_rank(), comm.Get_size()
local = sum(range(rank + 1, 1_000_001, size))      # each rank sums its stride
total = comm.reduce(local, op=MPI.SUM, root=0)
if rank == 0:
    print(total)   # 500000500000
```

## Pitfalls and misconceptions
- Parallel is not automatically faster: overhead, memory bandwidth and the serial fraction limit gains.
- Race conditions: without `reduction` or locks, threads updating `sum` corrupt it.
- GPUs help only for large, data-parallel work; copying data host to device can dominate.
- In CPython the GIL stops threads from running Python bytecode in parallel; use processes or native libraries for CPU-bound work.
- MPI and OpenMP are often combined (MPI across nodes, OpenMP within a node).

## Interview questions
1. **OpenMP vs MPI?** Shared-memory threads on one node versus message-passing processes that can span nodes.
2. **What is a CUDA kernel?** A function launched on the GPU and executed by many threads in parallel.
3. **State Amdahl's law.** Speed-up is bounded by 1 / (serial fraction); more workers cannot beat it.
4. **What is a race condition?** Concurrent unsynchronised access where at least one writes, giving nondeterministic results.
5. **Why use reduce?** To combine partial results from workers into one value safely.

## Recap
- OpenMP: threads, shared memory. MPI: processes, messages. CUDA: GPU kernels.
- Split data, compute locally, combine with a reduction.
- Serial parts and communication limit speed-up.
- Avoid races; use reductions.
- Python needs processes or native code for CPU parallelism.

## Sources
- `ML/ALL.md` p.028 "Parallel and Distributed Programming" (links to the NVIDIA CUDA zone, an MPI example page, OpenMP site and a tutorial; only names kept)
