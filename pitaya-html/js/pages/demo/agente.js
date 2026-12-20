// The job agent with Marlene. Her skills can be switched on and off to see the plan change.
Pitaya.page({
  setup(ctx) {
    const { demo, jobAgent } = Pitaya;
    const agent = jobAgent(ctx, {
      area: "finance",
      experience: ["admin", "finance"],
      // Email and documents from her office work, plus what she finished in this demo.
      have: [
        "EML-03",
        "EML-04",
        "DOC-05",
        ...demo.completed.map((id) => PitayaData.getBlueprint(id).competencyId),
      ],
      name: demo.profile.name,
      canChange: true,
      toLearn: () => demo.toLearn,
      setSkillToLearn: (id, wanted) => demo.setSkillToLearn(id, wanted),
    });
    return () => ({ needsPlan: false, agent: agent() });
  },
});
