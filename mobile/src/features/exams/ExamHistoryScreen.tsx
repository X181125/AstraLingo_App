import { useAuth } from "@/core/auth";
import QuizHeader from "./ExamHeader";
import { Feather } from "@expo/vector-icons";
import { createExamApi, requiresLogin, type HistoryItem } from "./exams";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, Pressable, View } from "react-native";
import { Text } from "@/ui/typography";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppColors } from "@/ui/theme";
import { Copy } from "@/ui/Learning";

export default function History() {
  const { token } = useAuth();
  const c = useAppColors();
  const examApi = useMemo(() => createExamApi(token), [token]);
  const [rows, setRows] = useState<HistoryItem[]>([]);
  const [message, setMessage] = useState("Loading…");
  const [login, setLogin] = useState(false);
  const [retry, setRetry] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setRows([]); setMessage("Loading…"); setLogin(false);
    examApi.history().then(data => {
      if (active) { setRows(data); setMessage(data.length ? "" : "You have no exam attempts yet."); }
    }).catch(e => { if (active) { setLogin(requiresLogin(e)); setMessage(requiresLogin(e) ? "Log in to view your exam history." : "Could not load exam history."); } });
    return () => { active = false; };
  }, [retry, examApi]));
  return <SafeAreaView style={{flex:1,backgroundColor:c.paper}}><ScrollView contentContainerStyle={{padding:20,gap:14,width:"100%",maxWidth:760,alignSelf:"center"}}>
    <QuizHeader title="Exam history" onBack={() => router.canDismiss() ? router.back() : router.replace("/study/exam")} />
    {!!message && <Copy>{message}</Copy>}
    {login && <Text accessibilityRole="button" style={{color:c.purpleDark}} onPress={() => router.replace("/login")}>Log in</Text>}
    {message === "Could not load exam history." && <Text accessibilityRole="button" style={{color:c.purpleDark}} onPress={() => setRetry(v=>v+1)}>Try again</Text>}
    {rows.map(row => <Pressable key={row.id} accessibilityRole="button"
      onPress={() => router.push({pathname:"/study/exam/[id]",params:{id:row.examId,attempt:row.id}})}
      style={{backgroundColor:c.white,flexDirection:"row",alignItems:"center",gap:14,padding:16,borderRadius:16,borderWidth:1,borderColor:c.border}}>
      <View style={{width:44,height:44,borderRadius:14,backgroundColor:c.lavender,alignItems:"center",justifyContent:"center"}}><Feather name={row.correct === null ? "edit-3" : "award"} size={22} color={c.purpleDark}/></View>
      <View style={{flex:1,gap:4}}><Text style={{color:c.ink,fontSize:18,fontWeight:"600"}}>{row.title}</Text>
      <Text style={{color:c.muted}}>{new Date(row.startedAt).toLocaleString()} · {row.correct === null ? "Continue exam" : row.correct + " / " + row.total}</Text>
      </View><Feather name="chevron-right" size={18} color={c.muted}/>
    </Pressable>)}
  </ScrollView></SafeAreaView>;
}
