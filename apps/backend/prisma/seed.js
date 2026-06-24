// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Clean existing data
  await prisma.comment.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.projectMember.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});

  // Create users
  const admin = await prisma.user.create({
    data: {
      email: 'admin@teamsync.local',
      passwordHash: await bcrypt.hash('Admin@123', 10),
      name: 'Admin User',
      role: 'ADMIN',
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@teamsync.local',
      passwordHash: await bcrypt.hash('Manager@123', 10),
      name: 'Project Manager',
      role: 'MANAGER',
    },
  });

  const member1 = await prisma.user.create({
    data: {
      email: 'alice@teamsync.local',
      passwordHash: await bcrypt.hash('Member@123', 10),
      name: 'Alice Johnson',
      role: 'MEMBER',
    },
  });

  const member2 = await prisma.user.create({
    data: {
      email: 'bob@teamsync.local',
      passwordHash: await bcrypt.hash('Member@123', 10),
      name: 'Bob Smith',
      role: 'MEMBER',
    },
  });

  // Create project
  const project = await prisma.project.create({
    data: {
      name: 'Website Redesign',
      description: 'Complete redesign of the company website',
      ownerId: manager.id,
    },
  });

  // Add project members
  await prisma.projectMember.createMany({
    data: [
      { projectId: project.id, userId: manager.id, role: 'MANAGER' },
      { projectId: project.id, userId: member1.id, role: 'MEMBER' },
      { projectId: project.id, userId: member2.id, role: 'MEMBER' },
    ],
  });

  // Create tasks
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Design homepage mockups',
        description: 'Create Figma designs for the new homepage',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        assigneeId: member1.id,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      },
    }),
    prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Implement responsive layout',
        description: 'Build the responsive grid and layout system',
        status: 'TODO',
        priority: 'HIGH',
        assigneeId: member2.id,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
    }),
    prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Create component library',
        description: 'Document and organize reusable components',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: member1.id,
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Setup CI/CD pipeline',
        description: 'Configure GitHub Actions for automated testing',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: member2.id,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Write API documentation',
        description: 'Document all endpoints with examples',
        status: 'DONE',
        priority: 'LOW',
        assigneeId: member1.id,
        dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      },
    }),
  ]);

  // Add comments to first task
  await prisma.comment.createMany({
    data: [
      {
        taskId: tasks[0].id,
        authorId: member1.id,
        body: 'Started working on the desktop version mockups.',
      },
      {
        taskId: tasks[0].id,
        authorId: manager.id,
        body: 'Looks great so far! Please ensure mobile variants are included.',
      },
    ],
  });

  console.log('✅ Database seeded successfully!');
  console.log('\nTest accounts:');
  console.log('Admin: admin@teamsync.local / Admin@123');
  console.log('Manager: manager@teamsync.local / Manager@123');
  console.log('Member: alice@teamsync.local / Member@123');
  console.log('Member: bob@teamsync.local / Member@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
