const operations = {
    trialCopy: "Trial copy. Don't enter real patient data.",
    /** A code or a message that was sent (`SendState`) */
    sendStates: {
        waiting: "Waiting to be sent",
        sent: "Sent",
        delivered: "Delivered",
        notDelivered: "Not delivered",
        tooLate: "Too late to send",
        unknown: "Not known",
    },
    /** Something done at a time (`TimedState`) */
    timedStates: {
        waitingForItsTime: "Waiting for its time",
        working: "Working",
        done: "Done",
        noLongerNeeded: "No longer needed",
        missed: "Missed its time",
        failed: "Failed",
    },
};

export default operations;
