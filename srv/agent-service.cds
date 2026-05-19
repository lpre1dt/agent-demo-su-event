service AgentService {

  /**
   * Send a message to the AI agent and get a response.
   * The agent can look up products, check stock, calculate discounts,
   * and create sales orders using its built-in tools.
   */
  action chat(message : String) returns String;

}
