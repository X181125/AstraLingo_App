import { useAuth } from "@/core/auth";
import PaperSheet from "./paper-sheet";
import QuizHeader from "./ExamHeader";
import { Feather } from "@expo/vector-icons";
import { ExternalLink } from "@/ui/external-link";
import { createExamApi, requiresLogin, type Attempt, type ExamSummary } from "./exams";
import { API_URL as API_BASE_URL } from "@/core/api";
import { router, useLocalSearchParams } from "expo-router";
import { usePauseOnBlur } from '@/core/usePauseOnBlur';
import { useAudioPlayer } from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View, StyleSheet } from "react-native";
import { Text } from "@/ui/typography";
import { Copy } from "@/ui/Learning";
import { Button } from "@/ui/UI";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, heading, useAppColors } from "@/ui/theme";

function Recording({path}: { path: string }) {
  const player = useAudioPlayer(path.startsWith("https://") ? path : API_BASE_URL.replace(/\/api\/?$/, "") + path);
  const [error, setError] = useState(false);
  usePauseOnBlur(player);
  return <>
    <Button label="Play recording" onPress={async () => {
      setError(false);
      try { await player.seekTo(0); player.play(); }
      catch { setError(true); }
    }} />
    {error && <Copy>Unable to play this recording. Try again.</Copy>}
  </>;
}

export default function ExamPage() {
  const c = useAppColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const { token } = useAuth();
  const examApi = useMemo(() => createExamApi(token), [token]);
  const { id, attempt: attemptId, mini } = useLocalSearchParams<{ id: string; attempt?: string; mini?: string }>();
  const [exam, setExam] = useState<ExamSummary | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [login, setLogin] = useState(false);
  const [confirmSubmit,setConfirmSubmit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const lock = useRef(false);
  const clockOffset = useRef(0);
  const sync = useCallback((row: Attempt) => {
    clockOffset.current = Date.parse(row.serverTime) - Date.now();
    setClock(Date.parse(row.serverTime));
    setAttempt(row);
  }, []);
  const attemptedExpiry = useRef<string | null>(null);
  const report = useCallback((e: unknown) => {
    setLogin(requiresLogin(e));
    setError(requiresLogin(e) ? "Log in to take this exam and save your score." : e instanceof Error ? e.message : "Unable to load exam.");
  }, []);
  useEffect(() => {
    let active = true;
    setError(""); setLogin(false); setExam(null); setAttempt(null); setConfirmSubmit(false); attemptedExpiry.current = null;
    async function load() {
      const detail = await examApi.detail(id);
      if (active) setExam(detail);
      if (attemptId) {
        const row = await examApi.attempt(attemptId);
        if (row.examId !== id) throw new Error("This attempt belongs to a different exam.");
        if (active) sync(row);
      } else if (mini === "1" && active) {
        const row = await examApi.start(id);
        if (active) { sync(row); router.setParams({attempt:row.id}); }
      }
    }
    load().catch(e => { if (active) report(e); });
    return () => { active = false; };
  }, [id, attemptId, mini, reload, report, sync, examApi]);

  const act = useCallback(async (task: () => Promise<Attempt>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setLogin(false);
    try {
      const row = await task();
      sync(row);
      if (row.id !== attemptId) router.setParams({ attempt: row.id });
    } catch (e) { report(e); }
    finally { lock.current = false; setBusy(false); }
  }, [attemptId, report, sync]);
  useEffect(() => {
    if (!attempt || attempt.submittedAt) return;
    const timer = setInterval(() => setClock(Date.now() + clockOffset.current), 500);
    return () => clearInterval(timer);
  }, [attempt?.id, attempt?.submittedAt]);
  const remaining = attempt ? Math.max(0, Math.ceil((Date.parse(attempt.expiresAt) - clock) / 1000)) : 0;
  useEffect(() => {
    if (attempt && !attempt.submittedAt && remaining === 0 && !busy && attemptedExpiry.current !== attempt.id) {
      attemptedExpiry.current = attempt.id;
      act(() => examApi.attempt(attempt.id));
    }
  }, [attempt, remaining, busy, act]);
  function answer(index: number, choice: number) {
    if (!attempt || attempt.submittedAt || !remaining) return;
    void act(async () => {
      const saved = await examApi.answer(attempt.id, index, choice, attempt.revision);
      if (!saved.submittedAt && saved.answers[index] !== choice) {
        setError('This attempt changed elsewhere. Your last choice was not saved. Select it again.');
      }
      return saved;
    });
  }
  const finished = !!attempt?.submittedAt;
  const answered = attempt?.answers.filter(x => x >= 0).length ?? 0;
  const isQuiz = mini === "1" || (!!exam && !exam.paper);
  return <SafeAreaView style={s.screen}><ScrollView contentContainerStyle={[s.body,attempt?.paper && {maxWidth:1160}]}>
    <QuizHeader title={isQuiz ? "Mini Quiz" : "Online Exam"} onBack={() => router.canDismiss() ? router.back() : router.replace(isQuiz ? "/study/exam?mini=1" : "/study/exam")} />
    <View style={s.banner}>
      <Feather name={finished ? "award" : "book-open"} size={28} color="#FFD875" />
      <Text style={s.bannerTitle}>{exam?.title ?? "Online Exam"}</Text>
      {exam && <Text style={s.light}>{exam.paper ? "College Board · Official practice booklet" : exam.tags.join(" · ")}  |  {exam.questions} questions</Text>}
    </View>
    {["english-grammar","english-words","english-idioms"].includes(id) && <View style={{flexDirection:"row", flexWrap:"wrap", alignItems:"center", gap:8}}>
      <ExternalLink style={s.link} href="https://thetriviaapi.com/">Questions by The Trivia API</ExternalLink>
      <ExternalLink style={s.link} href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</ExternalLink>
    </View>}
    {id === "english-listening" && <ExternalLink style={s.link} href="https://dictionaryapi.dev/">Free Dictionary API · English voice backup</ExternalLink>}
    {id === "science-reading" && <View style={{gap:6}}>
      <ExternalLink style={s.link} href="https://huggingface.co/datasets/allenai/sciq">Passages and questions from SciQ · Allen Institute for AI</ExternalLink>
      <ExternalLink style={s.link} href="https://creativecommons.org/licenses/by-nc/3.0/">CC BY-NC 3.0</ExternalLink>
    </View>}
    {!!error && <View style={s.panel}><Text accessibilityRole="alert" style={{color:c.error}}>{error}</Text>
      {login ? <Button label="Log in" onPress={() => router.replace("/login")} />
        : <Button label="Try again" onPress={() => setReload(v => v+1)} />}</View>}
    {!error && (!exam || (mini !== '1' && attemptId && !attempt)) && <Copy>Loading exam…</Copy>}
    {mini === "1" && exam && !attempt && !error && <Copy>Preparing your quiz…</Copy>}
    {mini !== "1" && exam && !attempt && !attemptId && <View style={s.panel}>
      <Text style={s.title}>{exam.paper ? "Reading and Writing answer sheet" : "Before you start"}</Text>
      <Copy>{exam.questions} questions · {exam.durationMin} minutes</Copy>
      {exam.paper && <><Copy>Open the booklet for the passages and questions. Return here to select A–D for both modules. Your result is the number correct out of {exam.questions}.</Copy>
      <ExternalLink style={s.link} href={(exam.paper.url+"#page="+exam.paper.modulePages[0]) as `https://${string}`}>Open official question booklet ↗</ExternalLink></>}
      <Copy>Your answers are saved as you go. When time runs out, unanswered questions score zero.</Copy>
      <Button label="Start exam" disabled={busy || login} onPress={() => act(() => examApi.start(id))} /></View>}
    {attempt && <>
      {attempt.savedSet && <Copy>Using a saved question set from the provider.</Copy>}
      <View style={s.panel}>
        <Text style={s.title}>{finished ? "Your score" : "Time remaining"}</Text>
        <Text style={s.heading}>{finished ? attempt.correct + " / " + attempt.questions.length :
          Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2,"0")}</Text>
        <Copy>{finished ? Math.round(100 * (attempt.correct ?? 0) / attempt.questions.length) + "% correct" : answered + " of " + attempt.questions.length + " answered"}</Copy>
        <View style={s.track}><View style={[s.fill,{width:`${100*(finished ? attempt.correct ?? 0 : answered)/attempt.questions.length}%`}]} /></View>
      </View>
      {(attempt.passage || attempt.audio) && <View style={s.panel}>{!!attempt.passage && <Text style={s.passage}>{attempt.passage}</Text>}{attempt.audio && <Recording path={attempt.audio} />}</View>}
      {attempt.paper ? <PaperSheet key={attempt.id} attempt={attempt} disabled={busy || remaining === 0}
        onAnswer={answer} /> : attempt.questions.map((q, i) => <View key={i} style={s.panel}>
        {q.recording && <View style={{gap:6}}>
          <Recording path={q.recording.audio} />
          <ExternalLink style={s.link} href={q.recording.sourceUrl as `https://${string}`}>Recording credits · Wikimedia Commons</ExternalLink>
          <ExternalLink style={s.link} href={q.recording.license.url as `https://${string}`}>{q.recording.license.name}</ExternalLink>
        </View>}
        {!!q.context && <Text style={s.passage}>{q.context}</Text>}
        <Text style={s.title}>{i+1}. {q.prompt}</Text>
        {q.options.map((option, n) => <Pressable key={n} accessibilityRole="radio" aria-checked={attempt.answers[i]===n} accessibilityState={{checked:attempt.answers[i]===n}}
          disabled={finished || busy || remaining === 0} style={[s.option, attempt.answers[i]===n && s.selected]}
          onPress={() => answer(i, n)}>
          <View style={[s.letter,attempt.answers[i]===n && {backgroundColor:"#0961F5"}]}><Text style={{fontWeight:"600",color:attempt.answers[i]===n ? "white" : c.purpleDark}}>{String.fromCharCode(65+n)}</Text></View><Text style={{flex:1,color:c.ink,fontSize:15}}>{option}</Text></Pressable>)}
        {finished && <><Copy>Your answer: {q.options[attempt.answers[i]] ?? "Unanswered"}</Copy>
          <Text style={s.link}>Correct answer: {q.options[q.correct!]}</Text>{!!q.explanation && <Copy>{q.explanation}</Copy>}</>}
      </View>)}
      {finished ? <Button label="View exam history" onPress={() => router.push("/study/exam/history")} /> :
        confirmSubmit ? <View style={s.panel}><Text style={s.title}>Submit with {attempt.questions.length-answered} unanswered?</Text>
          <Button label="Submit now" disabled={busy} onPress={() => act(() => examApi.submit(attempt.id))}/>
          <Button secondary disabled={busy} label="Keep working" onPress={() => setConfirmSubmit(false)}/></View> :
        <Button label="Submit exam" disabled={busy} onPress={() => answered === attempt.questions.length ? act(() => examApi.submit(attempt.id)) : setConfirmSubmit(true)} />}
    </>}
  </ScrollView></SafeAreaView>;
}
const makeStyles = (c: typeof colors) => StyleSheet.create({
  screen:{flex:1,backgroundColor:c.paper},body:{width:"100%",maxWidth:760,alignSelf:"center",padding:20,gap:16,paddingBottom:44},
  banner:{borderRadius:20,backgroundColor:"#183664",padding:20,gap:8},bannerTitle:{fontSize:25,lineHeight:31,fontWeight:"600",color:"white"},
  light:{fontSize:14,color:"#E1EEFF"},track:{height:7,borderRadius:4,backgroundColor:c.lavender,overflow:"hidden"},fill:{height:7,backgroundColor:c.purple},
  letter:{width:32,height:32,borderRadius:12,backgroundColor:c.lavender,alignItems:"center",justifyContent:"center"},
  heading:{fontSize:27,fontFamily:heading,color:c.ink},title:{fontSize:18,fontWeight:"600",color:c.ink},
  panel:{padding:18,gap:12,borderRadius:18,backgroundColor:c.white,borderWidth:1,borderColor:c.border},
  passage:{fontSize:16,lineHeight:24,color:c.ink},
  link:{color:c.purpleDark,fontFamily:heading},
  option:{flexDirection:"row",alignItems:"center",gap:12,padding:10,borderRadius:14,borderWidth:1,borderColor:c.border},
  selected:{borderColor:c.purple,backgroundColor:c.lavender}
});
