"""完整问诊流程的业务调度器。"""

from __future__ import annotations

try:
    from PyQt5.QtCore import QObject, pyqtSignal
except ImportError:
    class QObject:  # type: ignore[no-redef]
        pass

    class _Signal:
        def emit(self, *args: object) -> None:
            del args

    def pyqtSignal(*args: object) -> _Signal:  # type: ignore[misc]
        del args
        return _Signal()

from .dialogue_state import ConsultationStateMachine, DialogueState
from .prompt_builder import PromptBuilder
from .questionnaire import OPTIONS, QUESTIONS, fuse_scores, normalized_scores, score_answers


class ConsultationManager(QObject):
    state_changed = pyqtSignal(str)
    quiz_question_ready = pyqtSignal(str, int, int)
    ai_answer_ready = pyqtSignal(str)
    report_data_ready = pyqtSignal(dict)
    error_occurred = pyqtSignal(str)

    def __init__(self, knowledge_base: object, bailian_api: object, model_name: str = "qwen-turbo") -> None:
        super().__init__()
        self.knowledge = knowledge_base
        self.api = bailian_api
        self.model_name = model_name
        self.state_machine = ConsultationStateMachine()
        self.question_index = 0
        self.questionnaire_result: dict = {}
        self.tongue_result: dict = {}
        self.symptoms: list[str] = []
        self.ai_summary = ""

    @property
    def state(self) -> DialogueState:
        return self.state_machine.state

    def _transition(self, event: str) -> None:
        state = self.state_machine.transition(event)
        self.state_changed.emit(state.name)

    def start(self) -> None:
        self.state_machine.reset()
        self.question_index = 0
        self._transition("start")

    def complete_profile(self) -> str:
        if self.state == DialogueState.IDLE:
            self.start()
        self._transition("profile_ready")
        return self.current_question()

    def start_constitution_quiz(self) -> str:
        if self.state == DialogueState.IDLE:
            self.start()
        if self.state == DialogueState.USER_REGISTRATION:
            self._transition("profile_ready")
        return self.current_question()

    def current_question(self) -> str:
        if self.question_index >= len(QUESTIONS):
            return "问卷已完成"
        text = QUESTIONS[self.question_index]
        self.quiz_question_ready.emit(text, self.question_index + 1, len(QUESTIONS))
        return text

    def answer_quiz_question(self, answer: int) -> str:
        if answer not in range(1, 6):
            raise ValueError("答案必须是 1 至 5")
        if self.state != DialogueState.CONSTITUTION_QUIZ:
            raise RuntimeError("当前不在问卷阶段")
        self.state_machine.quiz_answers.append(answer)
        self.question_index += 1
        if self.question_index < len(QUESTIONS):
            return self.current_question()
        self._transition("quiz_completed")
        self.analyze_quiz()
        return "分析完成"

    def analyze_quiz(self) -> dict:
        raw = score_answers(self.state_machine.quiz_answers)
        self.questionnaire_result = {"raw_scores": raw, "scores": normalized_scores(raw)}
        self._transition("quiz_analyzed")
        return self.questionnaire_result

    def set_tongue_result(self, result: dict) -> None:
        self.tongue_result = result
        self.state_machine.tongue_result = result
        if self.state == DialogueState.TONGUE_DIAGNOSIS:
            self._transition("tongue_done")

    def set_symptoms(self, text: str) -> None:
        self.symptoms = [item.strip() for item in text.replace("，", ",").split(",") if item.strip()]
        self.state_machine.symptoms = self.symptoms
        if self.state == DialogueState.QUESTION_COLLECT:
            self._transition("symptoms_done")

    def combined_result(self) -> dict:
        return fuse_scores(
            self.tongue_result.get("constitution_scores", {}),
            self.questionnaire_result.get("scores", {}),
        )

    def ask_ai(self, final: bool = True) -> str:
        combined = self.combined_result()
        constitution = combined["primary"]
        context = self.knowledge.rag_context_for_prompt(constitution, self.symptoms)
        messages = PromptBuilder.build_consult_prompt(
            self.tongue_result, self.symptoms, context,
            self.state_machine.dialogue_history, final=final,
        )
        try:
            if not self.api.configured:
                raise RuntimeError("百炼未配置")
            answer = self.api.chat(messages, stream=False, model=self.model_name)
        except Exception:
            answer = self.knowledge.get_offline_response(constitution)
        self.ai_summary = answer
        self.ai_answer_ready.emit(answer)
        return answer

    def diagnosis_data(self) -> dict:
        combined = self.combined_result()
        plans = self.knowledge.query_food_therapy(combined["primary"], top_k=3)
        data = {
            "constitution": combined["primary"],
            "confidence": combined["primary_score"],
            "constitution_scores": combined["all_scores"],
            "secondary": combined["secondary"],
            "tongue_features": self.tongue_result.get("features", []),
            "symptoms": self.symptoms,
            "food_therapy": plans,
            "ai_summary": self.ai_summary,
            "disclaimer": "本报告仅用于中医体质健康管理参考，不能替代执业医师诊断和治疗。",
        }
        self.report_data_ready.emit(data)
        return data


__all__ = ["ConsultationManager", "OPTIONS", "QUESTIONS"]