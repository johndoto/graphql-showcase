export interface ExampleQuery {
  title: string;
  description: string;
  query: string;
}

/** Ready-made queries for the explorer tab. Edit them freely in the UI. */
export const EXAMPLE_QUERIES: ExampleQuery[] = [
  {
    title: 'Public data',
    description: 'No sign-in needed. Touches the HR database and the Projects REST API.',
    query: `{
  departments {
    name
    headcount
  }
  projects {
    name
    status
  }
}`,
  },
  {
    title: 'Who am I?',
    description: 'The server reads your role from the Authorization header.',
    query: `{
  me {
    name
    roles
  }
}`,
  },
  {
    title: 'One query, three services',
    description:
      'Profile from the HR db, projects from the REST API, salary from Payroll. Try it as each role.',
    query: `{
  employee(id: "e3") {
    name
    title
    department { name }
    manager { name }
    projects {
      name
      status
      members { name }
    }
    salary {
      amount
      currency
      lastReview
    }
  }
}`,
  },
  {
    title: 'N+1 explosion',
    description:
      'Nested lists, as any staff role. Run it, turn DataLoader batching off, run again: 4 upstream calls become 23.',
    query: `{
  departments {
    name
    employees {
      name
      projects {
        name
        members { name }
      }
    }
  }
}`,
  },
  {
    title: 'Project budgets',
    description: 'Everyone sees projects; only admins see budgets.',
    query: `{
  projects {
    name
    budget
  }
}`,
  },
  {
    title: 'Payroll summary',
    description: 'Admin only. Joins Payroll data with HR departments.',
    query: `{
  payrollSummary {
    totalAnnual
    averageSalary
    byDepartment {
      department { name }
      totalAnnual
    }
  }
}`,
  },
];

/** The one query that powers the whole Team directory page. */
export const TEAM_DIRECTORY_QUERY = `query TeamDirectory {
  departments {
    id
    name
    headcount
    employees {
      id
      name
      title
      email
      projects { name status }
      salary { amount currency }
    }
  }
}`;
