import { invokeLLM, type Message } from "./_core/llm";
import { withUniversalCommunication } from "./astrologyKnowledge/synthesis/communicationPolicy";
import {
  runInterpretation,
  interpretationText,
} from "./astrologyKnowledge/synthesis/interpretationPipeline";
import { synthesizeChartForReading } from "./astrologyKnowledge/synthesis/readingBridge";
import { withCurrentQuestion } from "./_core/conversation";
import { buildAstrologyInterpreterSystem } from "./master-interpreter";
import { scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";
import type { ChartResult } from "./astronomy";

const HOST_SYSTEM = `Feature scope: answer the user’s actual question. For app navigation or general help, do not invent chart evidence. When a calculated chart is supplied, interpret it using the master directive.`;

export async function askHost(
  history: Array<{ role: "user" | "assistant"; content: string }>,
  question: string,
  chart?: ChartResult,
  mode: "natal" | "transit" | "combined" = "combined"
) {
  const calculated = chart
    ? await synthesizeChartForReading(chart, mode, question)
    : undefined;
  const systemInstructions = [HOST_SYSTEM];
  if (calculated) {
    const { canonicalChart } = calculated;
    systemInstructions.push(
      `Verified chart scope: ${mode}. Base instant: ${canonicalChart.utc}.${
        mode === "natal"
          ? ""
          : ` Selected transit instant: ${canonicalChart.transitDate}.`
      } Interpret the selected chart and use other dates in the conversation only as context.`
    );
  } else {
    systemInstructions.push(
      "No calculated chart is present. Provide general help only."
    );
  }

  const messages: Message[] = [
    {
      role: "system",
      content: buildAstrologyInterpreterSystem(...systemInstructions),
    },
    ...withCurrentQuestion(history, question, 6),
  ];

  const request = { messages, maxTokens: 1800 };
  const response = calculated
    ? await runInterpretation("CHART_HOST", calculated.synthesis, request)
    : await invokeLLM({ ...request, messages: withUniversalCommunication(request.messages) });
  const reading = scrubNonHoraryAstrologyJargon(interpretationText(response));
  if (!reading) {
    throw new Error(
      "HOST_AI_EMPTY_RESPONSE: AI provider returned no readable interpretation."
    );
  }
  return reading;
}
