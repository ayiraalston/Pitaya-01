// Use the learner’s quiz and completed practice automatically.
Pitaya.page({
  setup(ctx) {
    const { demo, jobAgent } = Pitaya;
    const area = Pitaya.param("area");
    const agent = jobAgent(ctx, {
      area: Object.hasOwn(PitayaData.jobAgentAreas, area) ? area : demo.area,
      experience: demo.answers.q4,
      have: demo.jobSkills(),
      name: demo.profile.name,
      canChange: false,
      toLearn: () => demo.toLearn,
      setSkillToLearn: (id, wanted) => demo.setSkillToLearn(id, wanted),
    });
    return () => ({ needsPlan: false, agent: agent() });
  },
});
