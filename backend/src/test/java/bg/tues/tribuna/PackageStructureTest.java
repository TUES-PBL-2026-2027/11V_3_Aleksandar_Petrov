package bg.tues.tribuna;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class PackageStructureTest {

    private static final Path SOURCES = Path.of("src/main/java");
    private static final Path ROOT_PACKAGE = SOURCES.resolve("bg/tues/tribuna");
    private static final Pattern IMPORT =
            Pattern.compile("(?m)^import\\s+(?:static\\s+)?bg\\.tues\\.tribuna\\.([a-z]\\w*)\\.");

    @Test
    void topLevelPackagesHaveNoCycles() {
        Map<String, Set<String>> graph = new TreeMap<>();
        for (Path file : javaFiles()) {
            Path relative = ROOT_PACKAGE.relativize(file);
            if (relative.getNameCount() < 2) {
                continue;
            }
            String from = relative.getName(0).toString();
            Matcher imports = IMPORT.matcher(read(file));
            while (imports.find()) {
                if (!imports.group(1).equals(from)) {
                    graph.computeIfAbsent(from, key -> new TreeSet<>()).add(imports.group(1));
                }
            }
        }
        assertThat(graph).isNotEmpty();

        Set<String> done = new HashSet<>();
        for (String start : graph.keySet()) {
            visit(start, graph, new ArrayList<>(), done);
        }
    }

    @Test
    void mainSourcesUseConstructorInjectionOnly() {
        assertThat(javaFiles()).isNotEmpty().allSatisfy(file -> assertThat(read(file)).doesNotContain("@Autowired"));
    }

    private void visit(String node, Map<String, Set<String>> graph, List<String> path, Set<String> done) {
        int seen = path.indexOf(node);
        if (seen >= 0) {
            throw new AssertionError("Package cycle: " + String.join(" -> ", path.subList(seen, path.size())) + " -> " + node);
        }
        if (done.contains(node)) {
            return;
        }
        path.add(node);
        for (String next : graph.getOrDefault(node, Set.of())) {
            visit(next, graph, path, done);
        }
        path.remove(path.size() - 1);
        done.add(node);
    }

    private static List<Path> javaFiles() {
        try (Stream<Path> files = Files.walk(SOURCES)) {
            return files.filter(file -> file.toString().endsWith(".java")).toList();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static String read(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
