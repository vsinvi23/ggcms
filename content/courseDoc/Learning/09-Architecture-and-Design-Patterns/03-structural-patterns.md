# Structural patterns: Adapter, Decorator, Proxy, Facade, Composite

## Why it matters
Structural patterns decide how objects are composed. Adapter, Decorator, Proxy and Facade are all "wrappers" and are routinely confused in interviews. The distinguishing question is: what does the wrapper do to the *interface*, and why? Language: Java.

## Core ideas

| Pattern | Intent | Interface vs. wrapped object | Wraps |
|---|---|---|---|
| Adapter | Convert one interface into another the client expects | **Different** interface | one object |
| Decorator | Add responsibilities to an object dynamically | **Same** interface | one object (chainable) |
| Proxy | Provide a surrogate that controls access to an object | **Same** interface | one object |
| Facade | Provide a simplified, unified interface to a subsystem | **New, simpler** interface | many objects |
| Composite | Compose objects into trees; treat leaf and group uniformly | **Same** interface | many children |

> **Note (source conflict, scope):** the source describes these patterns "based on general software engineering principles" and warns they are not in its primary materials. The definitions it gives are consistent with GoF. One correction: the infographic and handbook list "class explosion" as what Adapter prevents. That is not Adapter's intent; Adapter fixes *interface mismatch*. Class explosion is the problem Decorator (and Strategy) address.

Most of these use composition ("has-a") plus a shared interface ("is-a"): the wrapper implements the interface and holds a reference to another implementation.

## How it works

### Adapter
- **Problem:** your code expects interface `Target`; a third-party or legacy class (the Adaptee) offers something else.
- **Structure:** Client uses `Target`; `Adapter implements Target` and holds an `Adaptee`; each call is translated and delegated. The *object adapter* (composition) is preferred; a *class adapter* needs multiple inheritance, unavailable in Java for classes.
- **Use when:** integrating vendor SDKs, payment or notification providers, legacy systems, so you can swap vendors by replacing one adapter.
- **Do not use when:** you own both sides and can simply change the interface; or when you need to hide a whole subsystem (Facade), or add behaviour (Decorator).

![Adapter pattern: client, IReports target, XmlDataProviderAdapter bridging to XmlDataProvider](assets/adapter-xml-json-bridge.png)

The infographic shows the client calling `GetJsonData()` on the `IReports` target; the adapter calls `GetXmlData()` on the XML provider, converts XML to JSON, and returns JSON. (`secImg\Adapter.png` is the same figure at higher resolution and was used here.)

```java
interface Reports { String getJsonData(); }                    // Target

final class XmlDataProvider { String getXmlData() { return "<v>1</v>"; } }   // Adaptee

final class XmlDataProviderAdapter implements Reports {        // Adapter
    private final XmlDataProvider provider;
    XmlDataProviderAdapter(XmlDataProvider p) { this.provider = p; }
    @Override public String getJsonData() {
        String xml = provider.getXmlData();
        return xmlToJson(xml);                                  // translation lives here only
    }
    private String xmlToJson(String xml) { return "{\"v\":1}"; } // placeholder; use a real XML library
}
```

### Decorator
- **Problem:** features are independent and combinable (Mario: Height-Up, Gun, Star). Subclassing every combination gives an exponential number of classes (n features give up to 2^n combinations).
- **Structure:** `Component` interface; `ConcreteComponent`; abstract `Decorator implements Component` holding a `Component`; concrete decorators add behaviour before or after delegating.
- **Execution:** the call travels inward through wrappers to the base object, results bubble back out, each layer adding its part. Order matters and a decorator may short-circuit.
- **Use when:** add or remove responsibilities per instance at runtime; logging, compression, encryption, buffering (Java I/O streams are the canonical example).
- **Do not use when:** the extension is one fixed behaviour (subclass or plain method); callers rely on concrete type identity (`instanceof`); long chains make debugging hard.

![Decorator pattern using Mario power-ups: StarPower(GunPower(HeightUp(Mario)))](assets/decorator-mario-powerups.png)

The infographic contrasts an exploding class tree of "MarioWith..." classes with nested wrappers, and shows the UML: `ICharacter`, `Mario`, abstract `CharacterDecorator` holding an `ICharacter`, and concrete decorators. Its two application boxes are rich-text styling (bold, italic, underline) and form validation (email, SQL-injection, CSRF checkers).

```java
interface GameCharacter { String abilities(); }
final class Mario implements GameCharacter { public String abilities() { return "Mario"; } }

abstract class CharacterDecorator implements GameCharacter {
    protected final GameCharacter inner;
    protected CharacterDecorator(GameCharacter inner) { this.inner = inner; }
}
final class HeightUp extends CharacterDecorator {
    HeightUp(GameCharacter c) { super(c); }
    public String abilities() { return inner.abilities() + " + height"; }
}
final class GunPower extends CharacterDecorator {
    GunPower(GameCharacter c) { super(c); }
    public String abilities() { return inner.abilities() + " + gun"; }
}
// new GunPower(new HeightUp(new Mario())).abilities() -> "Mario + height + gun"
```

> **Note (source conflict):** the source's form-validation example stacks `EmailValidator`, `SQLInjectionChecker` and `CSSInjectionChecker` (the image says `CSRFChecker`) as decorators. As a demo of short-circuiting it is fine, but as security guidance it is weak: SQL injection is prevented by parameterized queries, XSS by context-aware output encoding, and CSRF by tokens or SameSite cookies, not by input "checker" wrappers. A validation pipeline where each step may reject is closer to Chain of Responsibility ([04](04-behavioral-patterns.md)). See [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).

### Proxy
- **Problem:** direct access is expensive, remote, or must be controlled.
- **Structure:** `Subject` interface; `RealSubject`; `Proxy implements Subject`, holds the real subject, and does work before or after delegating.
- **Kinds:** virtual (lazy creation), protection (access control), remote (hides network calls, as in RPC stubs), plus caching and logging proxies.
- **Use when:** lazy loading, authorization checks, remote stubs, caching.
- **Do not use when:** you need to add business behaviour (Decorator) or change the interface (Adapter).
- **Decorator vs Proxy:** the structure is nearly identical. A proxy typically *manages the lifecycle and access* of its subject (often creating it itself); a decorator receives its component from outside and *adds behaviour*.

![Proxy pattern: Client uses ISubject; Proxy delegates to RealSubject](assets/proxy-pattern-structure.png)

The diagram shows `Proxy` and `RealSubject` both realizing `ISubject`; the proxy has `checkAccess()`, `log()` and a delegating `request()`.

```java
interface Image { void display(); }
final class DiskImage implements Image {
    DiskImage(String path) { /* expensive load */ }
    public void display() { System.out.println("showing"); }
}
final class LazyImageProxy implements Image {          // virtual proxy
    private final String path; private Image real;
    LazyImageProxy(String path) { this.path = path; }
    public void display() {
        if (real == null) real = new DiskImage(path);  // created on first use
        real.display();
    }
}
```

### Facade
- **Problem:** a client must orchestrate many subsystem classes in the right order and becomes coupled to all of them.
- **Structure:** a `Facade` with a few coarse methods (`startComputer()`) that coordinates the subsystem classes, which do not know the facade exists.
- **Use when:** you want a simple entry point, to layer a system, or to honour the Law of Demeter ([01](01-design-principles-solid-and-friends.md)).
- **Do not use when:** the facade grows into a "god class" holding business logic, or when clients genuinely need fine-grained access (keep subsystem classes accessible too).
- **Facade vs Adapter:** Facade simplifies and hides a subsystem; Adapter makes one existing interface match another.

![Hand-drawn Facade example: Client calls ComputerFacade.startComputer, which drives PowerSupply, CoolingSystem, CPU, Memory, HardDrive, BIOS, OperatingSystem](assets/facade-computer-startup-example.png)

![Standard UML for Facade: Client, Facade.execute, subsystem classes](assets/facade-standard-uml.png)

### Composite
- **Problem:** tree-shaped part-whole data (file system, menus, org chart) where clients should not branch on "file or folder".
- **Structure:** `Component` interface; `Leaf`; `Composite` holding a list of `Component`; operations recurse.
- **Use when:** operations such as `size()` or `render()` apply to both single items and groups.
- **Do not use when:** the structure is flat, or leaf and composite behaviour differ so much that a shared interface becomes a lie (fat interface, `UnsupportedOperationException`, an LSP risk).
- **Decorator vs Composite:** both are recursive "is-a and has-a". Decorator wraps exactly one component to enhance it (a chain); Composite holds many to aggregate (a tree).

![Composite GoF UML](assets/composite-gof-uml.png)

![Composite file system example with FileSystemItem, File and Folder](assets/composite-filesystem-example.png)

The first diagram is the textbook form: `Component.doThis()`, `Leaf`, `Composite` with an `elements` collection that calls `doThis()` on each. The second applies it to `FileSystemItem` with `File` and `Folder` and a sample tree (root folder, file, image, sub-folder with two files).

```java
interface FsItem { long size(); }
record FileItem(long bytes) implements FsItem { public long size() { return bytes; } }
final class Folder implements FsItem {
    private final java.util.List<FsItem> children = new java.util.ArrayList<>();
    Folder add(FsItem c) { children.add(c); return this; }
    public long size() { return children.stream().mapToLong(FsItem::size).sum(); }
}
```

## Example
Choosing a wrapper for "call a partner payment API":
- Their SDK method names differ from ours: Adapter.
- Add retry, metrics, logging around it: Decorators on our `PaymentGateway` interface (in a distributed setting these concerns also move into sidecars and meshes, see [08](08-microservice-resilience-and-integration-patterns.md)).
- Lazy-create or authorize before calling it: Proxy.
- Hide five internal service calls behind `checkout()`: Facade (an API Gateway is a Facade at system scale).

## Pitfalls and misconceptions
- Calling any wrapper "adapter" or "decorator"; classify by interface change and intent.
- Adapter that grows business rules; keep it to translation.
- Decorator ordering bugs (encrypt-then-compress versus compress-then-encrypt differ greatly).
- Facade that forbids access to the subsystem, or accumulates logic.
- Composite with cycles in the tree causing infinite recursion.
- Proxy that changes semantics (cached stale data) without the caller knowing.

## Interview questions
1. **Adapter vs Decorator?** Adapter changes the interface to fit the client; Decorator keeps the interface and adds behaviour.
2. **Proxy vs Decorator?** Same shape; proxy controls access and lifecycle of its subject, decorator adds responsibilities to a component given to it.
3. **Facade vs Adapter?** Facade simplifies a subsystem; Adapter reconciles an incompatible interface.
4. **Why does Decorator beat inheritance for feature combinations?** Features compose at runtime; subclassing needs a class per combination.
5. **Name Decorator and Composite uses in the JDK.** `BufferedInputStream` wrapping an `InputStream` (Decorator); Swing `Container` holding `Component` (Composite). [added background]

## Recap
- Adapter translates, Decorator enriches, Proxy controls, Facade simplifies, Composite aggregates.
- Decorator and Proxy share a shape; intent separates them.
- Prefer object adapters (composition) over class adapters.
- Decorator solves feature-combination explosion, not Adapter.
- Facade enforces least knowledge; an API Gateway is its distributed form.
- Do not mistake input-validation decorators for real injection defences.

## Sources
- `Design Pattern.docx` (sections "Structural", Adapter, Decorator, Proxy, Façade, Composite, "Comparison of Structural Patterns", "Composite and Decorator", "Mastering the Decorator Design Pattern"; images image2-image9)
- `secImg\Adapter.png`, `secImg\Decorator.png` (higher-resolution copies of docx figures)
- GoF definitions and JDK examples `[added background]`.
