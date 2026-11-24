import java.util.*;
import javax.tools.*;
import com.sun.source.util.JavacTask;
public class ParseJava {
 public static void main(String[] args) throws Exception {
  JavaCompiler c=ToolProvider.getSystemJavaCompiler();
  DiagnosticCollector<JavaFileObject> errors=new DiagnosticCollector<>();
  try(StandardJavaFileManager fm=c.getStandardFileManager(errors,null,null)) {
   JavacTask task=(JavacTask)c.getTask(null,fm,errors,List.of("-proc:none","-encoding","UTF-8"),null,fm.getJavaFileObjects(args));
   int n=0;for(Object unit:task.parse())n++;
   for(Diagnostic<?> d:errors.getDiagnostics()){System.out.println(d);if(d.getKind()==Diagnostic.Kind.ERROR)throw new Exception("Java parse failure");}
   System.out.println("Syntax parsed "+n+" Java files. No Android type/link verification.");
  }
 }
}
