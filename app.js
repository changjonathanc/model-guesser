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
  const reviewButton = document.getElementById("review-button");
  const reviewPlayAgainButton = document.getElementById("review-play-again-button");
  const restartButton = document.getElementById("restart-button");
  const modeInputs = [...document.querySelectorAll('input[name="view-mode"]')];
  const siteUrl = "https://changjonathanc.github.io/model-guesser/";
  let currentShareText = "";

  const state = {
    index: 0,
    mode: "rendered",
    phase: "playing",
    rounds: [],
  };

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
    currentShareText =
      "I scored " + score + "/" + quizData.questions.length +
      " on Model Guesser: IMO 2026. Can you beat me?";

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

  async function copyResult() {
    const text = currentShareText + "\n" + siteUrl;

    try {
      if (navigator.clipboard && globalThis.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else if (!copyWithFallback(text)) {
        throw new Error("Copy command failed.");
      }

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

    state.phase = "results";
    questionView.hidden = true;
    resultsView.hidden = false;
    scoreValue.textContent = score + " / " + quizData.questions.length;
    scoreSummary.textContent =
      score === quizData.questions.length
        ? "Perfect score. Transcript identities remain hidden."
        : "You identified " + score + " of " + quizData.questions.length +
          " correctly. Transcript identities remain hidden.";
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
    state.phase = "playing";
    state.index = 0;
    state.rounds = newRounds();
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

  state.rounds = newRounds();
  renderQuestion(false);
})();
