
import { Stack, router } from "expo-router";
import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert } from "react-native";
import { Upload, FileText, Database } from "lucide-react-native";
import { useMoleculeStore } from "@/store/moleculeStore";
import * as DocumentPicker from "expo-document-picker";
import type { Molecule, MoleculeType } from "@/types/molecule";
import { parsePDB } from "@/utils/pdbParser";

export default function UploadScreen() {
  const [name, setName] = useState("");
  const [type, setType] = useState<MoleculeType>("protein");
  const [fileContent, setFileContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [format, setFormat] = useState<"pdb" | "pdbqt" | "cif" | "xyz" | "mol2">("pdb");

  const addMolecule = useMoleculeStore((state) => state.addMolecule);

  const types: { value: MoleculeType; label: string; color: string }[] = [
    { value: "protein", label: "Protein", color: "#6366f1" },
    { value: "ligand", label: "Ligand", color: "#ec4899" },
    { value: "crystal", label: "Crystal", color: "#14b8a6" },
    { value: "lipid", label: "Lipid", color: "#f59e0b" },
    { value: "led", label: "LED", color: "#8b5cf6" },
  ];

  const formats: { value: "pdb" | "pdbqt" | "cif" | "xyz" | "mol2"; label: string }[] = [
    { value: "pdb", label: "PDB" },
    { value: "pdbqt", label: "PDBQT" },
    { value: "cif", label: "CIF" },
    { value: "xyz", label: "XYZ" },
    { value: "mol2", label: "MOL2" },
  ];

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setFileName(asset.name);
        
        const response = await fetch(asset.uri);
        const text = await response.text();
        setFileContent(text);

        const ext = asset.name.split(".").pop()?.toLowerCase();
        if (ext === "pdb" || ext === "pdbqt" || ext === "cif" || ext === "xyz" || ext === "mol2") {
          setFormat(ext);
        }

        if (!name) {
          setName(asset.name.replace(/\.[^/.]+$/, ""));
        }
      }
    } catch (err) {
      console.error("Error picking file:", err);
      Alert.alert("Error", "Failed to pick file");
    }
  };

  const handleLoadFromPDB = () => {
    Alert.alert(
      "Load from PDB",
      "This feature requires backend integration. For now, please upload a local file.",
      [{ text: "OK" }]
    );
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter a name");
      return;
    }

    if (!fileContent) {
      Alert.alert("Error", "Please select a file");
      return;
    }

    try {
      let metadata: Molecule["metadata"] = {};

      if (format === "pdb" || format === "pdbqt") {
        const parsed = parsePDB(fileContent);
        metadata = {
          residues: parsed.residues,
          atoms: parsed.atoms.length,
          chains: parsed.chains,
        };
      }

      const molecule: Molecule = {
        id: Date.now().toString(),
        name: name.trim(),
        type,
        fileContent,
        format,
        createdAt: new Date(),
        metadata,
      };

      addMolecule(molecule);
      Alert.alert("Success", "Molecule added successfully", [
        { text: "OK", onPress: () => router.back() }
      ]);
    } catch (err) {
      console.error("Error saving molecule:", err);
      Alert.alert("Error", "Failed to parse or save molecule");
    }
  };

  return (
    <View style={styles.background}>
      <Stack.Screen options={{
        headerShown: true,
        title: "Load Molecule",
        headerStyle: { backgroundColor: "#0a0a0a" },
        headerTintColor: "#fff",
      }} />

      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.label}>Molecule Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter name"
            placeholderTextColor="#666"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.typeGrid}>
            {types.map((t) => (
              <TouchableOpacity
                key={t.value}
                style={[
                  styles.typeButton,
                  type === t.value && { ...styles.typeButtonActive, borderColor: t.color },
                ]}
                onPress={() => setType(t.value)}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    type === t.value && { color: t.color },
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Format</Text>
          <View style={styles.formatRow}>
            {formats.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[
                  styles.formatButton,
                  format === f.value && styles.formatButtonActive,
                ]}
                onPress={() => setFormat(f.value)}
              >
                <Text
                  style={[
                    styles.formatButtonText,
                    format === f.value && styles.formatButtonTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Source</Text>

          <TouchableOpacity
            style={styles.sourceCard}
            onPress={handlePickFile}
          >
            <View style={styles.sourceIcon}>
              <Upload color="#6366f1" size={24} />
            </View>
            <View style={styles.sourceContent}>
              <Text style={styles.sourceTitle}>Upload File</Text>
              <Text style={styles.sourceDescription}>
                {fileName || "Select PDB, PDBQT, CIF, XYZ, or MOL2 file"}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sourceCard}
            onPress={handleLoadFromPDB}
          >
            <View style={styles.sourceIcon}>
              <Database color="#ec4899" size={24} />
            </View>
            <View style={styles.sourceContent}>
              <Text style={styles.sourceTitle}>Load from PDB</Text>
              <Text style={styles.sourceDescription}>
                Fetch from Protein Data Bank
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {fileContent && (
          <View style={styles.previewSection}>
            <Text style={styles.label}>Preview</Text>
            <View style={styles.previewCard}>
              <FileText color="#9ca3af" size={20} />
              <Text style={styles.previewText}>
                {fileContent.split("\n").length} lines loaded
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveButton, !fileContent && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!fileContent}
        >
          <Text style={styles.saveButtonText}>Save Molecule</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 12,
  },
  input: {
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#fff",
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
    borderColor: "#2a2a2a",
  },
  typeButtonActive: {
    backgroundColor: "#1a1a1a",
    borderWidth: 2,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#9ca3af",
  },
  formatRow: {
    flexDirection: "row",
    gap: 8,
  },
  formatButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  formatButtonActive: {
    backgroundColor: "#6366f1",
    borderColor: "#6366f1",
  },
  formatButtonText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#9ca3af",
  },
  formatButtonTextActive: {
    color: "#fff",
  },
  sourceCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  sourceIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#0a0a0a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  sourceContent: {
    flex: 1,
  },
  sourceTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 4,
  },
  sourceDescription: {
    fontSize: 14,
    color: "#9ca3af",
  },
  previewSection: {
    marginBottom: 24,
  },
  previewCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  previewText: {
    fontSize: 14,
    color: "#9ca3af",
    fontWeight: "500" as const,
  },
  saveButton: {
    backgroundColor: "#6366f1",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 40,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#fff",
  },
});
