// The job agent with Marlene. Her skills can be switched on and off to see the plan change.
Pitaya.page({
  setup(ctx) {
    const { demo, jobAgent } = Pitaya;
    const area = Pitaya.param("area");
    const agent = jobAgent(ctx, {
      area: Object.hasOwn(PitayaData.jobAgentAreas, area) ? area : demo.area,
      experience: demo.answers.q4,
      have: demo.demonstrated(),
      name: demo.profile.name,
      canChange: true,
      toLearn: () => demo.toLearn,
      setSkillToLearn: (id, wanted) => demo.setSkillToLearn(id, wanted),
    });
    return () => ({ needsPlan: false, agent: agent() });
  },
});
