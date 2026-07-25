(function () {
  "use strict";

  const dataElement = document.getElementById("quiz-data");
  const quizData = JSON.parse(dataElement.textContent);

  const questionView = document.getElementById("question-view");
  const resultsView = document.getElementById("results-view");
  const problemLabel = document.getElementById("problem-label");
  const problemText = document.getElementById("problem-text");
  const transcriptGrid = document.getElementById("transcript-grid");
  const previousProblemButton = document.getElementById("previous-problem");
  const nextProblemButton = document.getElementById("next-problem");
  const liveStatus = document.getElementById("live-status");
  const scoreValue = document.getElementById("score-value");
  const scoreSummary = document.getElementById("score-summary");
  const shareOnXLink = document.getElementById("share-x-button");
  const copyResultButton = document.getElementById("copy-result-button");
  const shareStatus = document.getElementById("share-status");
  const reviewToolbar = document.getElementById("review-toolbar");
  const reviewScore = document.getElementById("review-score");
  const copyProblemButton = document.getElementById("copy-problem-button");
  const reviewButton = document.getElementById("review-button");
  const reviewPlayAgainButton = document.getElementById("review-play-again-button");
  const restartButton = document.getElementById("restart-button");
  const modeInputs = [...document.querySelectorAll('input[name="view-mode"]')];
  const quizTimer = document.querySelector("[data-quiz-timer]");
  const scoreTime = document.querySelector("[data-score-time]");
  const siteUrl =
    quizData.siteUrl || "https://changjonathanc.github.io/model-guesser/";
  const shareTitle = quizData.shareTitle || "Model Guesser: IMO 2026";
  let currentShareText = "";
  let timerInterval = null;

  const problemSourceText = [
    String.raw`There are \(2026\) integers greater than \(1\) written on a blackboard, not necessarily different. In a move, Confucius chooses two integers \(m>1\) and \(n>1\) from different places on the blackboard and replaces these two integers with

\[ \gcd(m,n) \qquad\text{and}\qquad \frac{\operatorname{lcm}(m,n)}{\gcd(m,n)}. \]

He continues to make moves while it is possible to do so.

(a) Prove that, regardless of the choices of Confucius, after finitely many moves, exactly one integer \(M\) on the blackboard is greater than \(1\).

(b) Prove that the value of \(M\) does not depend on the choices of Confucius.

_(Note that \(\gcd(x,y)\) denotes the greatest common divisor of positive integers \(x\) and \(y\), and \(\operatorname{lcm}(x,y)\) denotes the least common multiple of \(x\) and \(y\).)_`,
    String.raw`Let \(ABC\) be a triangle and let points \(M\) and \(N\) be the midpoints of sides \(AB\) and \(AC\), respectively. Let points \(K\) and \(L\) be chosen strictly inside triangles \(BMC\) and \(BNC\), respectively, such that \(K\) lies strictly inside triangle \(ABL\) and \(L\) lies strictly inside triangle \(AKC\). Suppose that

\[ \angle KBA=\angle ACL,\qquad \angle LBK=\angle LNC,\qquad\text{and}\qquad \angle LCK=\angle BMK. \]

Let \(O\) be the circumcentre of triangle \(AKL\). Prove that

\[ OM=ON. \]`,
    String.raw`Let \(n\) be a positive integer. Liu Bang and Xiang Yu have a stick of length \(1\) and want to divide it between themselves. Liu marks at most \(n\) points on the stick, and then Xiang marks at most \(n\) points on the stick. The marked points are distinct. Then, the stick is cut at all marked points, creating a number of pieces. Afterwards, they take turns claiming any unclaimed piece of the stick, with Liu going first. Each player’s goal is to maximise the total length of their own pieces.

For each \(n\), determine the largest value \(c\) such that Liu may guarantee a total length of at least \(c\), regardless of Xiang’s play.`,
    String.raw`Shan-Yu and Mulan are playing a game. Let \(\theta\) be an angle with

\[ 0^\circ<\theta<180^\circ \]

known to both players. Initially, Shan-Yu makes a paper triangle \(\mathcal T\) with measurements of his choice. Then, they repeatedly perform the following steps:

- If \(\mathcal T\) has at least one angle measuring exactly \(\theta\), then the game stops and Mulan wins.

- Otherwise, Mulan chooses a point \(P\) on the perimeter of \(\mathcal T\), different from its three vertices. She then makes a straight cut from \(P\) to the opposite vertex of \(\mathcal T\), splitting it into two triangles.

- Shan-Yu discards one of the two triangles. The remaining triangle becomes the new \(\mathcal T\).


For which real values of \(\theta\) can Mulan guarantee her victory in finitely many steps, no matter how Shan-Yu plays?`,
    String.raw`Let \(\mathbb R_{>0}\) be the set of positive real numbers. Determine all functions

\[ f:\mathbb R_{>0}\to\mathbb R_{>0} \]

such that

\[ \sqrt{\frac{x^2+f(y)^2}{2}} \;\geq\; \frac{f(x)+y}{2} \;\geq\; \sqrt{x f(y)} \]

for every \(x,y\in\mathbb R_{>0}\).`,
    String.raw`Let \(a_1,a_2,a_3,\ldots\) be an infinite sequence of positive integers greater than \(1\). Suppose that for all positive integers \(n\), the number \(a_{n+1}\) is the smallest positive integer greater than \(a_n\) such that

\[ \gcd(a_{n+1},a_i)>1 \]

for every \(i=1,2,\ldots,n\). Prove that there exist positive integers \(T\) and \(L\) such that

\[ a_{n+T}=a_n+L \]

for every positive integer \(n\).

_(Note that \(\gcd(x,y)\) denotes the greatest common divisor of positive integers \(x\) and \(y\).)_`,
  ];

  const state = {
    index: 0,
    mode: "rendered",
    phase: "playing",
    rounds: [],
    startedAt: null,
    elapsedMs: null,
  };

  function formatElapsed(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const clock = minutes + ":" + String(seconds).padStart(2, "0");

    return hours > 0 ? hours + ":" + String(minutes).padStart(2, "0") +
      ":" + String(seconds).padStart(2, "0") : clock;
  }

  function formatShareElapsed(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const parts = [];

    if (hours > 0) parts.push(hours + "h");
    if (minutes > 0) parts.push(minutes + "m");
    if (seconds > 0 || parts.length === 0) parts.push(seconds + "s");
    return parts.join(" ");
  }

  function updateTimer() {
    if (!quizTimer || state.startedAt === null) return;
    const elapsed = state.elapsedMs === null
      ? globalThis.performance.now() - state.startedAt
      : state.elapsedMs;
    quizTimer.textContent = formatElapsed(elapsed);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.startedAt = globalThis.performance.now();
    state.elapsedMs = null;
    if (quizTimer) {
      quizTimer.hidden = false;
      updateTimer();
      timerInterval = window.setInterval(updateTimer, 1000);
    }
  }

  function finishTimer() {
    if (state.startedAt === null || state.elapsedMs !== null) return;
    state.elapsedMs = Math.max(
      0,
      globalThis.performance.now() - state.startedAt,
    );
    stopTimer();
    updateTimer();
  }

  function resetTimer() {
    stopTimer();
    state.startedAt = null;
    state.elapsedMs = null;
    if (quizTimer) {
      quizTimer.hidden = true;
      quizTimer.textContent = "0:00";
    }
    if (scoreTime) {
      scoreTime.hidden = true;
      scoreTime.textContent = "";
    }
  }

  function randomInteger(maxExclusive) {
    if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
      const value = new Uint32Array(1);
      const range = 0x100000000;
      const limit = range - (range % maxExclusive);

      do {
        globalThis.crypto.getRandomValues(value);
      } while (value[0] >= limit);

      return value[0] % maxExclusive;
    }

    return Math.floor(Math.random() * maxExclusive);
  }

  function shuffle(values) {
    const shuffled = [...values];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const otherIndex = randomInteger(index + 1);
      [shuffled[index], shuffled[otherIndex]] =
        [shuffled[otherIndex], shuffled[index]];
    }

    return shuffled;
  }

  function newRounds() {
    const half = quizData.questions.length / 2;
    const correctSides = shuffle(
      quizData.questions.map(function (_, index) {
        return index < half ? 0 : 1;
      }),
    );

    return quizData.questions.map(function (question, index) {
      const correctSide = correctSides[index];
      const otherTranscript = 1 - question.answer;
      const order = correctSide === 0
        ? [question.answer, otherTranscript]
        : [otherTranscript, question.answer];

      return {
        order,
        correctSide,
        choice: null,
      };
    });
  }

  function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeTranscriptSection(title, content, rendered) {
    const section = makeElement("section", "transcript-section");
    if (title) {
      section.append(makeElement("h4", "transcript-section-title", title));
    }

    if (rendered) {
      const prose = makeElement("div", "prose transcript-prose");
      prose.innerHTML = content;
      section.append(prose);
    } else {
      const pre = makeElement("pre", "raw-text", content);
      section.append(pre);
    }

    return section;
  }

  function makeTranscriptCard(question, round, side) {
    const letter = side === 0 ? "A" : "B";
    const transcript = question.transcripts[round.order[side]];
    const card = makeElement("article", "transcript-card");
    card.setAttribute("aria-labelledby", "transcript-" + letter.toLowerCase());

    const header = makeElement("header", "transcript-header");
    const title = makeElement("h3", "transcript-title", "Transcript " + letter);
    title.id = "transcript-" + letter.toLowerCase();

    const scroll = makeElement("div", "transcript-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("aria-label", "Transcript " + letter + " contents");

    const renderedView = makeElement("div", "transcript-view");
    renderedView.dataset.view = "rendered";
    renderedView.append(
      makeTranscriptSection(null, transcript.renderedChain, true),
      makeTranscriptSection("Final answer", transcript.renderedFinal, true),
    );

    const rawView = makeElement("div", "transcript-view");
    rawView.dataset.view = "raw";
    rawView.append(
      makeTranscriptSection(null, transcript.rawChain, false),
      makeTranscriptSection("Final answer", transcript.rawFinal, false),
    );

    scroll.append(renderedView, rawView);

    header.append(title);
    if (state.phase === "playing") {
      const button = makeElement(
        "button",
        "guess-button",
        "This is " + quizData.labels.primary,
      );
      button.type = "button";
      button.dataset.side = String(side);
      button.setAttribute(
        "aria-label",
        "Choose Transcript " + letter + " as " + quizData.labels.primary,
      );
      button.addEventListener("click", function () {
        recordChoice(side);
      });
      header.append(button);
    }

    card.append(header, scroll);
    return card;
  }

  function applyMode() {
    document.querySelectorAll("[data-view]").forEach(function (view) {
      view.hidden = view.dataset.view !== state.mode;
    });
  }

  function getScore() {
    return state.rounds.reduce(function (total, round) {
      return total + Number(round.choice === round.correctSide);
    }, 0);
  }

  function prepareShareResult(score) {
    const timingText = state.elapsedMs === null
      ? ""
      : " in " + formatShareElapsed(state.elapsedMs);
    currentShareText =
      "I scored " + score + "/" + quizData.questions.length +
      timingText + " on " + shareTitle + ". Can you beat me?";

    const intentUrl = new URL("https://twitter.com/intent/tweet");
    intentUrl.searchParams.set("text", currentShareText);
    intentUrl.searchParams.set("url", siteUrl);
    shareOnXLink.href = intentUrl.toString();
    copyResultButton.textContent = "Copy result";
    shareStatus.textContent = "";
  }

  function copyWithFallback(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  }

  async function writeToClipboard(text) {
    if (navigator.clipboard && globalThis.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    if (!copyWithFallback(text)) {
      throw new Error("Copy command failed.");
    }
  }

  async function copyProblem() {
    const problemIndex = state.index;

    try {
      await writeToClipboard(problemSourceText[problemIndex]);
      if (state.index === problemIndex) copyProblemButton.textContent = "Copied";
    } catch {
      if (state.index === problemIndex) copyProblemButton.textContent = "Copy failed";
    }
  }

  async function copyResult() {
    const text = currentShareText + "\n" + siteUrl;

    try {
      await writeToClipboard(text);

      copyResultButton.textContent = "Copied";
      shareStatus.textContent = "Result copied.";
    } catch {
      shareStatus.textContent = "Copy failed. Try Share on X instead.";
    }
  }

  function renderQuestion(shouldScroll) {
    const question = quizData.questions[state.index];
    const round = state.rounds[state.index];
    const isReview = state.phase === "review";

    questionView.hidden = false;
    resultsView.hidden = true;
    problemLabel.textContent = "IMO 2026 · Problem " + question.problemNumber;
    previousProblemButton.hidden = !isReview;
    nextProblemButton.hidden = !isReview;
    previousProblemButton.disabled = state.index === 0;
    nextProblemButton.disabled = state.index === quizData.questions.length - 1;
    reviewToolbar.hidden = !isReview;
    if (quizTimer) quizTimer.hidden = state.phase !== "playing";
    copyProblemButton.textContent = "Copy";
    if (isReview) {
      reviewScore.textContent = getScore() + " / " + quizData.questions.length;
    }
    problemText.innerHTML = question.statementHtml;
    transcriptGrid.replaceChildren(
      makeTranscriptCard(question, round, 0),
      makeTranscriptCard(question, round, 1),
    );
    liveStatus.textContent = "";
    applyMode();
    if (shouldScroll) questionView.scrollIntoView({ block: "start" });
  }

  function recordChoice(side) {
    if (state.phase !== "playing") return;

    const answeredIndex = state.index;
    const round = state.rounds[state.index];
    if (round.choice !== null) return;

    round.choice = side;
    document.querySelectorAll(".guess-button").forEach(function (button) {
      button.disabled = true;
      if (Number(button.dataset.side) === side) button.classList.add("is-selected");
    });
    const isLastQuestion = answeredIndex === quizData.questions.length - 1;
    if (isLastQuestion) finishTimer();
    liveStatus.textContent = isLastQuestion
      ? "Choice saved. Calculating your score."
      : "Choice saved. Loading the next problem.";

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (state.phase !== "playing" || state.index !== answeredIndex) return;

        if (isLastQuestion) {
          renderResults();
          return;
        }

        state.index += 1;
        renderQuestion(true);
      });
    });
  }

  function navigateProblems(offset) {
    if (state.phase !== "review") return;

    const nextIndex = state.index + offset;
    if (nextIndex < 0 || nextIndex >= quizData.questions.length) return;
    state.index = nextIndex;
    renderQuestion(true);
  }

  function renderResults() {
    const score = getScore();

    finishTimer();
    state.phase = "results";
    questionView.hidden = true;
    resultsView.hidden = false;
    scoreValue.textContent = score + " / " + quizData.questions.length;
    scoreSummary.textContent =
      score === quizData.questions.length
        ? "Perfect score."
        : "You identified " + score + " of " + quizData.questions.length +
          " correctly.";
    if (scoreTime && state.elapsedMs !== null) {
      scoreTime.hidden = false;
      scoreTime.textContent = "Time " + formatElapsed(state.elapsedMs);
    }
    prepareShareResult(score);

    resultsView.scrollIntoView({ block: "start" });
    shareOnXLink.focus({ preventScroll: true });
  }

  function reviewQuiz() {
    state.phase = "review";
    state.index = 0;
    renderQuestion(true);
  }

  function restartQuiz() {
    resetTimer();
    state.phase = "playing";
    state.index = 0;
    state.rounds = newRounds();
    if (quizTimer) startTimer();
    renderQuestion(true);
  }

  modeInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      if (input.checked) {
        state.mode = input.value;
        applyMode();
      }
    });
  });

  copyProblemButton.addEventListener("click", copyProblem);
  copyResultButton.addEventListener("click", copyResult);
  reviewButton.addEventListener("click", reviewQuiz);
  restartButton.addEventListener("click", restartQuiz);
  reviewPlayAgainButton.addEventListener("click", restartQuiz);
  previousProblemButton.addEventListener("click", function () {
    navigateProblems(-1);
  });
  nextProblemButton.addEventListener("click", function () {
    navigateProblems(1);
  });

  if (quizData.questions.length !== 6) {
    throw new Error("The quiz must contain exactly six questions.");
  }
  if (problemSourceText.length !== quizData.questions.length) {
    throw new Error("Each problem must have matching source text.");
  }

  state.rounds = newRounds();
  if (quizTimer) startTimer();
  renderQuestion(false);
})();
