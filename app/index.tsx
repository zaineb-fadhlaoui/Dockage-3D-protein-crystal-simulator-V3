
import { Stack, router } from "expo-router";
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useMoleculeStore } from "@/store/moleculeStore";
import { LinearGradient } from "expo-linear-gradient";
import { Atom, Dna, FlaskConical, Box, Plus } from "lucide-react-native";

export default function HomeScreen() {
  const molecules = useMoleculeStore((state) => state.molecules);

  const stats = {
    proteins: molecules.filter(m => m.type === "protein").length,
    ligands: molecules.filter(m => m.type === "ligand").length,
    crystals: molecules.filter(m => m.type === "crystal").length,
    total: molecules.length,
  };

  return (
    <View style={styles.background}>
      <Stack.Screen options={{ 
        headerShown: true,
        title: "",
        headerStyle: { backgroundColor: "#0a0a0a" },
        headerTintColor: "#fff",
      }} />
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>3D Docking</Text>
              <Text style={styles.subtitle}>Crystal Lab</Text>
            </View>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => router.push("/upload")}
            >
              <Plus color="#fff" size={24} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.statsGrid}>
              <StatCard
                icon={<Dna color="#6366f1" size={28} />}
                label="Proteins"
                value={stats.proteins}
                gradient={["#312e81", "#1e1b4b"]}
              />
              <StatCard
                icon={<Atom color="#ec4899" size={28} />}
                label="Ligands"
                value={stats.ligands}
                gradient={["#831843", "#500724"]}
              />
              <StatCard
                icon={<Box color="#14b8a6" size={28} />}
                label="Crystals"
                value={stats.crystals}
                gradient={["#134e4a", "#042f2e"]}
              />
              <StatCard
                icon={<FlaskConical color="#f59e0b" size={28} />}
                label="Total"
                value={stats.total}
                gradient={["#78350f", "#451a03"]}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              
              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => router.push("/upload")}
              >
                <View style={styles.actionIcon}>
                  <Plus color="#6366f1" size={24} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Load Molecule</Text>
                  <Text style={styles.actionDescription}>
                    Import PDB, PDBQT, or CIF files
                  </Text>
                </View>
              </TouchableOpacity>

              {molecules.length > 0 && (
                <TouchableOpacity 
                  style={styles.actionCard}
                  onPress={() => router.push("/viewer")}
                >
                  <View style={styles.actionIcon}>
                    <Atom color="#ec4899" size={24} />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionTitle}>3D Viewer</Text>
                    <Text style={styles.actionDescription}>
                      Visualize molecular structures
                    </Text>
                  </View>
                </TouchableOpacity>
              )}

              {molecules.length >= 1 && (
                <TouchableOpacity 
                  style={styles.actionCard}
                  onPress={() => {
                    const protein = molecules.find(m => m.type === "protein");
                    if (protein) {
                      useMoleculeStore.getState().setSelectedMolecule(protein);
                      
                      const mockEntry = {
                        id: `entry_${Date.now()}`,
                        moleculeId: protein.id,
                        name: "Active Site Pocket",
                        residues: ["SER195", "HIS57", "ASP102"],
                        pocketCoords: {
                          x: 0,
                          y: 0,
                          z: 0,
                          radius: 4,
                        },
                      };
                      useMoleculeStore.getState().setSelectedEntry(mockEntry);
                      
                      const mockKey = {
                        id: `key_${Date.now()}`,
                        moleculeId: `ligand_${Date.now()}`,
                        name: "Ligand Key",
                        ligandContent: "",
                      };
                      useMoleculeStore.getState().setSelectedKey(mockKey);
                    }
                    router.push("/docking");
                  }}
                >
                  <View style={styles.actionIcon}>
                    <FlaskConical color="#14b8a6" size={24} />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionTitle}>Start Docking</Text>
                    <Text style={styles.actionDescription}>
                      Simulate key-entry interactions
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {molecules.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Molecules</Text>
                {molecules.slice(-5).reverse().map((molecule) => (
                  <View key={molecule.id} style={styles.moleculeCardContainer}>
                    <TouchableOpacity 
                      style={styles.moleculeCard}
                      onPress={() => {
                        useMoleculeStore.getState().setSelectedMolecule(molecule);
                        router.push("/viewer");
                      }}
                    >
                      <View style={styles.moleculeIcon}>
                        {molecule.type === "protein" && <Dna color="#6366f1" size={20} />}
                        {molecule.type === "ligand" && <Atom color="#ec4899" size={20} />}
                        {molecule.type === "crystal" && <Box color="#14b8a6" size={20} />}
                      </View>
                      <View style={styles.moleculeInfo}>
                        <Text style={styles.moleculeName}>{molecule.name}</Text>
                        <Text style={styles.moleculeType}>
                          {molecule.type} • {molecule.format.toUpperCase()}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={styles.dockingButton}
                      onPress={() => {
                        useMoleculeStore.getState().setSelectedMolecule(molecule);
                        
                        const mockEntry = {
                          id: `entry_${Date.now()}`,
                          moleculeId: molecule.id,
                          name: "Active Site Pocket",
                          residues: ["SER195", "HIS57", "ASP102"],
                          pocketCoords: {
                            x: 0,
                            y: 0,
                            z: 0,
                            radius: 4,
                          },
                        };
                        useMoleculeStore.getState().setSelectedEntry(mockEntry);
                        
                        const mockKey = {
                          id: `key_${Date.now()}`,
                          moleculeId: `ligand_${Date.now()}`,
                          name: "Ligand Key",
                          ligandContent: "",
                        };
                        useMoleculeStore.getState().setSelectedKey(mockKey);
                        
                        router.push("/docking");
                      }}
                    >
                      <FlaskConical color="#14b8a6" size={16} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
    </View>
  );
}

function StatCard({ 
  icon, 
  label, 
  value, 
  gradient 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: number; 
  gradient: readonly [string, string, ...string[]];
}) {
  return (
    <LinearGradient
      colors={gradient}
      style={styles.statCard}
    >
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </LinearGradient>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: "#fff",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: "#6366f1",
    fontWeight: "600" as const,
    marginTop: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#6366f1",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    width: "48%",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
  },
  statIcon: {
    marginBottom: 12,
  },
  statValue: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: "#fff",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: "#9ca3af",
    fontWeight: "500" as const,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#fff",
    marginBottom: 16,
  },
  actionCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#0a0a0a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: "#9ca3af",
  },
  moleculeCardContainer: {
    marginBottom: 8,
    flexDirection: "row",
    gap: 8,
  },
  moleculeCard: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  dockingButton: {
    width: 48,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  moleculeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#0a0a0a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  moleculeInfo: {
    flex: 1,
  },
  moleculeName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 4,
  },
  moleculeType: {
    fontSize: 13,
    color: "#9ca3af",
  },
});
