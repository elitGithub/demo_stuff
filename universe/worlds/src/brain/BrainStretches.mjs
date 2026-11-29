export const BrainStretches = Object.freeze({
  /**
   * @param {{olderSeqs: ReadonlyArray<number>, storedSummaries: ReadonlyArray<{fromSeq: number, toSeq: number}>, maxTurns: number}} options
   * @returns {ReadonlyArray<Readonly<{fromSeq: number, toSeq: number, seqs: ReadonlyArray<number>}>>}
   */
  cut({ olderSeqs, storedSummaries, maxTurns }) {
    const runs = [];
    let run = [];
    for (const seq of olderSeqs) {
      const isCovered = storedSummaries.some(
        (summary) => summary.fromSeq <= seq && seq <= summary.toSeq,
      );
      if (isCovered) {
        if (run.length > 0) {
          runs.push(run);
        }
        run = [];
      } else {
        run.push(seq);
        if (run.length >= maxTurns) {
          runs.push(run);
          run = [];
        }
      }
    }
    if (run.length > 0) {
      runs.push(run);
    }
    return Object.freeze(runs.map((seqs) => Object.freeze({
      fromSeq: seqs[0],
      toSeq: seqs[seqs.length - 1],
      seqs: Object.freeze(seqs),
    })));
  },
});
