//화면 레이아웃
import { Stack } from 'expo-router';
import "../firebase";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="home" />
      <Stack.Screen name="board" />
      <Stack.Screen name="recommend" />
      <Stack.Screen name="course" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="setting" />
    </Stack>
  );
}