# Behavioral patterns: Strategy, Observer, Command, Chain of Responsibility, Template Method

## Why it matters
Behavioral patterns govern how objects communicate and who is responsible for what. They are the object-level ancestors of familiar distributed ideas: Observer is pub-sub, Command is a queued message, Chain of Responsibility is a middleware pipeline. Language: Java.

## Core ideas

| Pattern | Intent | Mechanism |
|---|---|---|
| Strategy | Define a family of interchangeable algorithms, encapsulate each, let them vary independently of the client | context holds a strategy interface (composition) |
| Observer | One-to-many dependency: when the subject changes, all observers are notified | subject keeps a list of observers |
| Command | Encapsulate a request as an object (parameterize, queue, log, undo) | command holds receiver; invoker calls `execute()` |
| Chain of Responsibility | Pass a request along handlers until one handles it | each handler holds `next` |
| Template Method | Define an algorithm's skeleton in a base class, deferring steps to subclasses | inheritance; final template method |

Template Method is the one pattern here built on inheritance; the others use composition.

## How it works

### Strategy
- **Structure:** `Strategy` interface, concrete strategies, `Context` with a field of the interface type, delegating the work.
- **Use when:** several ways to do one thing (payment methods, sorting, pricing, retry policy), selectable at runtime; replaces `if/else` chains (OCP).
- **Do not use when:** only one algorithm exists, or the variation is a one-line lambda difference (just pass a lambda/`Comparator`). Strategy is for *how* a task is done; for *adding* behaviour use Decorator.
- **Strategy vs Decorator (source):** Strategy picks one of several mutually exclusive algorithms and the context delegates straight to it. Decorator stacks additive features in any order.
- **Strategy vs State:** structurally the same; State changes itself as the object's state changes, Strategy is chosen by the client. [added background]

![Strategy pattern: Robot context with IStrategy and WingFly, JetFly, NoFly](assets/strategy-robot-fly-behaviors.png)

The diagram shows `Context (Robot)` holding an `IStrategy` and swapping `WingFly`, `JetFly` or `NoFly` at runtime. It marks the problem as inheritance causing a class per behaviour combination.

```java
@FunctionalInterface interface FlyBehavior { String fly(); }

final class Robot {
    private FlyBehavior flyBehavior;
    Robot(FlyBehavior initial) { this.flyBehavior = initial; }
    void setFlyBehavior(FlyBehavior b) { this.flyBehavior = b; }   // runtime swap
    String fly() { return flyBehavior.fly(); }
}
// new Robot(() -> "jets").fly();  robot.setFlyBehavior(() -> "cannot fly");
```

### Observer
- **Problem:** dependents need to know when state changes; polling wastes effort.
- **Structure:** `Observable` (`subscribe`, `unsubscribe`, `notify`), `Observer` (`update`). Notification is push-based from the subject; observers may then pull details.
- **Use when:** UI events, domain events inside a process, cache invalidation, notification on upload.
- **Do not use when:** you need guaranteed, ordered, durable delivery across processes. Use a broker ([07](07-distributed-systems-communication-protocols-and-messaging.md)). Beware notification storms, unpredictable ordering and observer leaks (memory leak if never unsubscribed).
- **Trade-off (source):** the concrete subject owns both business logic and the observer list, which strains SRP; extract an event bus if it grows.

![Observer pattern: YouTube channel as subject, subscribers as observers](assets/observer-youtube-channel.png)

The diagram: `IObservable` with `subscribe/unsubscribe/notify`, `IObserver.update()`, a `Concrete Channel` with a subscribers list and `uploadVideo()`, and a `Concrete Subscriber`. Flow: `uploadVideo()`, `notify()`, loop, `update()`.

```java
import java.util.*;
import java.util.function.Consumer;

final class Channel {
    private final List<Consumer<String>> subscribers = new ArrayList<>();
    void subscribe(Consumer<String> s)   { subscribers.add(s); }
    void unsubscribe(Consumer<String> s) { subscribers.remove(s); }
    void uploadVideo(String title) {
        for (Consumer<String> s : List.copyOf(subscribers)) s.accept(title); // copy: safe if an observer unsubscribes
    }
}
```

### Command
- **Structure:** `Command` interface (`execute`, optional `undo`); `ConcreteCommand` holding a `Receiver`; `Invoker` (remote control, menu, queue) that only calls `execute()`; the client wires command to receiver.
- **Use when:** undo/redo, macro recording, task queues, scheduling, transactional logs, decoupling a button from what it does.
- **Do not use when:** a simple callback suffices; the extra class per action adds little.
- **Distributed link:** a command object that is serialized and queued is essentially a message (CQRS "commands", see [09](09-data-management-saga-cqrs-event-sourcing.md)).

![Command pattern: Client, Invoker Remote, ICommand, LightOnCmd, Receiver Light](assets/command-light-remote.png)

The diagram numbers the flow: (1) client creates `LightOnCmd`, (2) binds it to the `Light` receiver, (3) passes it to the `Remote` invoker, (4) user presses the button, (5-6) invoker calls `execute()` which calls `receiver.turnOn()`.

```java
interface Command { void execute(); void undo(); }
final class Light { void on() {} void off() {} }
final class LightOn implements Command {
    private final Light light;
    LightOn(Light l) { this.light = l; }
    public void execute() { light.on(); }
    public void undo()    { light.off(); }
}
final class Remote {
    private final java.util.Deque<Command> history = new java.util.ArrayDeque<>();
    void press(Command c) { c.execute(); history.push(c); }
    void undoLast()       { if (!history.isEmpty()) history.pop().undo(); }
}
```

### Chain of Responsibility
- **Structure:** abstract handler with a `next` reference; each concrete handler either handles, partially handles then forwards, or passes on.
- **Use when:** the handler is not known in advance: ATM note dispensing (1000, 500, 100 denominations), approval workflows by amount or days, logging levels, servlet filters and HTTP middleware.
- **Do not use when:** every request must be handled (a request can fall off the end unhandled; provide a terminal handler), or when ordering rules are complex enough to need explicit routing.
- **Versus Decorator:** both chain wrappers, but in CoR any handler may stop the chain and the point is *choosing a handler*; in Decorator every layer contributes and delegates.

```java
abstract class MoneyHandler {
    private final MoneyHandler next; private final int note;
    MoneyHandler(int note, MoneyHandler next) { this.note = note; this.next = next; }
    void dispense(int amount) {
        int count = amount / note;
        if (count > 0) System.out.println(count + " x " + note);
        int rest = amount % note;
        if (rest > 0) {
            if (next == null) throw new IllegalStateException("cannot dispense " + rest);
            next.dispense(rest);
        }
    }
}
final class Note1000 extends MoneyHandler { Note1000(MoneyHandler n) { super(1000, n); } }
final class Note500  extends MoneyHandler { Note500(MoneyHandler n)  { super(500, n); } }
final class Note100  extends MoneyHandler { Note100(MoneyHandler n)  { super(100, null); } }
// new Note1000(new Note500(new Note100(null))).dispense(2600);
```

### Template Method
- **Structure:** abstract class with a `final` template method that calls steps in a fixed order; some steps abstract, some with defaults (hooks); subclasses fill in the steps.
- **Use when:** a mandatory pipeline with varying steps: ML training (load, preprocess, train, evaluate, save), a financial flow (validate funds, debit, credit, validate), framework lifecycles.
- **Do not use when:** you need to vary the algorithm at runtime or combine variations (prefer Strategy); deep hierarchies become fragile.

![Template Method: ModelTrainer with templateMethod calling step1, step2, step3; ConcreteTrainerA and B](assets/template-method-model-trainer.png)

```java
abstract class ModelTrainer {
    public final void trainPipeline() {      // final: subclasses cannot reorder
        loadData(); preprocess(); train(); evaluate(); save();
    }
    protected abstract void loadData();
    protected void preprocess() { /* default */ }
    protected abstract void train();
    protected abstract void evaluate();
    protected void save() { /* default */ }
}
```

## Example
An order-completed flow in one process: `OrderService` publishes to an observer list (email, billing); each handler runs as a `Command` placed on a work queue; rendering price uses a `Strategy` per customer tier. Promote the observer list to a message topic when consumers live in other services.

## Pitfalls and misconceptions
- Using Strategy where the "strategy" actually needs the context's private state, leading to bloated interfaces.
- Observer notifying while observers modify the list (concurrent modification); copy first.
- Command with `undo` that does not capture enough prior state.
- CoR without a terminal handler; silent drop of requests.
- Template Method not marked `final`, letting subclasses break the order.
- Treating Strategy and State as different structures; they differ by intent.

## Interview questions
1. **Strategy vs Template Method?** Both vary an algorithm. Strategy swaps whole algorithms via composition at runtime; Template Method fixes the skeleton and varies steps via inheritance at compile time.
2. **How does Observer differ from pub-sub?** Observer is in-process with direct references; pub-sub adds a broker so publisher and subscriber are decoupled in time and space.
3. **How would you implement undo?** Command objects with `execute` and `undo`, kept on a stack; or memento snapshots.
4. **Chain of Responsibility vs Decorator?** CoR selects who handles (may stop); Decorator layers behaviour and always delegates.
5. **Where do you see CoR in web stacks?** Servlet filters, Express/ASP.NET middleware, Spring Security's filter chain.

## Recap
- Strategy: swap algorithms; Observer: broadcast changes; Command: request as object; CoR: find a handler; Template: fixed skeleton.
- All but Template Method use composition and interfaces.
- Observer and Command map directly to messaging in distributed systems.
- Pick Strategy for "how", Decorator for "also".
- Guard Observer lists and terminate chains.

## Sources
- `Design Pattern.docx` (sections "Behavioral": Strategy, Observer, Command, Chain of Responsibility, Template Method; "Strategy and Decorator"; images image10-image13)
- GoF structure and Java idioms `[added background]`.
