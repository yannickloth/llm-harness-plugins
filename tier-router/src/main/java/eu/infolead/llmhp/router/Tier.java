package eu.infolead.llmhp.router;

/** Tier bands, ascending: 04-l-sergeant < 08-l-warrant-officer < 11-l-lieutenant.
 *
 * The band names are the ranks the gateway serves; there is no band without a
 * rank behind it. Keep the enum in ascending order so ordinal() reads as
 * "cheaper -> stronger". */
enum Tier {
    SERGEANT, WARRANT_OFFICER, LIEUTENANT;

    static Tier from(String s) {
        return switch (s.toLowerCase()) {
            case "04-l-sergeant", "sergeant" -> SERGEANT;
            case "08-l-warrant-officer", "warrant-officer", "warrant_officer" -> WARRANT_OFFICER;
            case "11-l-lieutenant", "lieutenant" -> LIEUTENANT;
            default -> WARRANT_OFFICER;
        };
    }

    /** The tier label exposed in JSON: the rank name, agent name, and proxy model name. */
    String proxyName() {
        return switch (this) {
            case SERGEANT -> "04-l-sergeant";
            case WARRANT_OFFICER -> "08-l-warrant-officer";
            case LIEUTENANT -> "11-l-lieutenant";
        };
    }

    double relativeCost() {
        return switch (this) {
            case SERGEANT -> 0.25;
            case WARRANT_OFFICER -> 1.0;
            case LIEUTENANT -> 12.0;
        };
    }
}
