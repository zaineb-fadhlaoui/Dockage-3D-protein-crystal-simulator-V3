
import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ 
        title: "Not Found",
        headerStyle: { backgroundColor: "#0a0a0a" },
        headerTintColor: "#fff",
      }} />
      <View style={styles.container}>
        <Text style={styles.title}>Screen not found</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Go back home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#0a0a0a",
  },
  title: {
    fontSize: 20,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 16,
  },
  link: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#6366f1",
    borderRadius: 8,
  },
  linkText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#fff",
  },
});
