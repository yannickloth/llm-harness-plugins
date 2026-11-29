import java.io.*;
import java.nio.charset.*;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;
import java.util.stream.*;

/**
 * GammaPlacementChecker — mechanical pre-check for IVP Gate B
 * (`/review-ivp-to-convergence refactor`). Verifies the structural core of
 * the post-refactor state straight from the driver registry (canonical
 * @ivpRegistry/@ivpDriver/@ivpElement tag form, ivp-knowledge.md §10):
 * IVP-1 |Γ(e)| ≥ 1 for every element; IVP-3 no module holds elements with
 * different Γ sets; IVP-4 no Γ set scattered across modules (exact set
 * equality = placement); drift — each element's `file=` exists under the
 * module root; agreement — Γ sets and @ivpDriver `governs=` agree in both
 * directions. Module(e) = directory of e's `file=` path (the flat partition;
 * parent/child dirs are distinct modules). Nesting's causal test, element
 * form and every other semantic check stay with the LLM auditors.
 *
 * Usage: java GammaPlacementChecker.java <module-root> [registry-file|dir ...]
 * Exit: 0 = no findings, 1 = findings, 2 = usage error. Without registry
 * args, walks <module-root> for files carrying @ivpElement tags.
 */
public final class GammaPlacementChecker {

  static final Pattern TAG = Pattern.compile("@ivp(Element|Driver)\\s+(\\S+)\\s+(.*)");
  static final Pattern ATTR = Pattern.compile("(\\w+)=((?:\"[^\"]*\")|\\S+)");
  static final Set<String> SKIP =
      Set.of(".git", "node_modules", "build", "target", "dist", ".idea", ".sdlc-guardrails");

  record Elt(String name, String module, String file, Set<String> gamma, String form) {}

  public static void main(String[] args) throws IOException {
    if (args.length < 1 || !Files.isDirectory(Path.of(args[0]))) {
      System.err.println("usage: java GammaPlacementChecker.java <module-root> [registry-file|dir ...]");
      System.exit(2);
    }
    Path root = Path.of(args[0]);
    List<String> findings = new ArrayList<>();
    Set<String> drivers = new LinkedHashSet<>();
    Map<String, Set<String>> governs = new LinkedHashMap<>();
    Map<String, Elt> elements = new LinkedHashMap<>();

    for (Path p : registryFiles(root, args)) {
      for (String raw : Files.readAllLines(p, StandardCharsets.UTF_8)) {
        String line = raw.replaceFirst("^\\s*(?://+|/\\*+|\\*+/|\\*|<!|--|#)+\\s*", "").trim();
        Matcher m = TAG.matcher(line);
        if (!m.matches()) continue;
        String name = m.group(2);
        Map<String, String> attr = new LinkedHashMap<>();
        Matcher a = ATTR.matcher(m.group(3));
        while (a.find()) attr.put(a.group(1), a.group(2).replaceAll("^\"|\"$", ""));
        if (m.group(1).equals("Element")) {
          String file = attr.getOrDefault("file", ""), form = attr.getOrDefault("form", "");
          if (file.isEmpty() || !attr.containsKey("gamma")
              || !(form.equals("single") || form.equals("irreducible")))
            findings.add("✗ parse " + p.getFileName() + ": malformed @ivpElement " + name
                + " (need file= gamma=\"{…}\" form=single|irreducible)");
          Set<String> gamma = splitList(attr.getOrDefault("gamma", "").replaceAll("[{}]", ""));
          if (attr.containsKey("gamma") && gamma.isEmpty())
            findings.add("✗ IVP-1 " + name + " has empty Γ");
          if (!file.isBlank() && !Files.exists(root.resolve(file.replaceAll(":\\d+$", ""))))
            findings.add("✗ drift " + name + " file " + file + " not found under root");
          if (elements.put(name, new Elt(name, moduleOf(file), file, gamma, form)) != null)
            findings.add("✗ parse duplicate @ivpElement " + name);
        } else {
          drivers.add(name);
          if (!attr.containsKey("artifact"))
            findings.add("✗ parse @ivpDriver " + name + " missing artifact=");
          governs.put(name, splitList(attr.getOrDefault("governs", "")));
        }
      }
    }

    List<Elt> elts = List.copyOf(elements.values());
    Map<String, Map<String, List<String>>> byModule = new TreeMap<>();
    for (Elt e : elts)
      byModule.computeIfAbsent(e.module(), k -> new LinkedHashMap<>())
          .computeIfAbsent(e.gamma().toString(), k -> new ArrayList<>()).add(e.name());
    for (var mod : byModule.entrySet())
      if (mod.getValue().size() > 1)
        findings.add("✗ IVP-3 module " + mod.getKey() + " holds mixed Γ: " + mod.getValue());
    Map<String, List<String>> byGamma = new TreeMap<>();
    byModule.forEach((mod, sets) -> sets.forEach((key, names) ->
        byGamma.computeIfAbsent(key, k -> new ArrayList<>()).add(mod)));
    for (var g : byGamma.entrySet())
      if (g.getValue().size() > 1)
        findings.add("✗ IVP-4 Γ " + g.getKey() + " scattered across modules " + g.getValue());

    Set<String> referenced = new TreeSet<>();
    elts.forEach(e -> referenced.addAll(e.gamma()));
    for (String g : referenced)
      if (!drivers.contains(g))
        findings.add("✗ agreement Γ names driver " + g + " but no @ivpDriver declares it");
    for (var d : governs.entrySet()) {
      Set<String> expected = new TreeSet<>();
      elts.stream().filter(e -> e.gamma().contains(d.getKey())).map(Elt::name).forEach(expected::add);
      if (!expected.equals(d.getValue()))
        findings.add("✗ agreement @ivpDriver " + d.getKey() + " governs=" + d.getValue()
            + " but Γ implies " + expected);
    }

    System.out.println("=== IVP Γ-PLACEMENT CHECK ===");
    System.out.println("root: " + root + " — " + elts.size() + " elements, "
        + drivers.size() + " drivers, " + byModule.size() + " modules");
    if (findings.isEmpty()) {
      System.out.println("✓ no findings — placement consistent with Γ");
      return;
    }
    findings.forEach(System.out::println);
    System.out.println("✗ " + findings.size() + " finding(s)");
    System.exit(1);
  }

  /** Registry inputs: explicit args (files or dirs), else a walk of root. */
  static List<Path> registryFiles(Path root, String[] args) throws IOException {
    List<Path> out = new ArrayList<>();
    for (int i = 1; i < args.length; i++) {
      Path p = Path.of(args[i]);
      out.addAll(Files.isDirectory(p) ? walkRegistry(p) : List.of(p));
    }
    return args.length == 1 ? walkRegistry(root) : out;
  }

  static List<Path> walkRegistry(Path base) throws IOException {
    try (Stream<Path> s = Files.walk(base)) {
      return s.filter(Files::isRegularFile)
          .filter(p -> {
            for (Path part : p) if (SKIP.contains(part.toString())) return false;
            return true;
          })
          .filter(p -> {
            try {
              return Files.size(p) < 2_000_000 && Files.readString(p).contains("@ivpElement");
            } catch (IOException e) {
              return false;
            }
          })
          .collect(Collectors.toList());
    }
  }

  static String moduleOf(String file) {
    String f = file.replaceAll(":\\d+$", "").replace('\\', '/');
    return f.contains("/") ? f.substring(0, f.lastIndexOf('/')) : "(root)";
  }

  static Set<String> splitList(String v) {
    Set<String> out = new TreeSet<>();
    for (String s : v.split(",")) if (!s.isBlank()) out.add(s.trim());
    return out;
  }
}
