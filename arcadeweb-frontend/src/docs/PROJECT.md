# ArcadeOT project

## What we are building

ArcadeOT is a multi-tenant industrial monitoring service. It helps plant owners check how their sites and equipment are performing without having to travel to a site and read the control-panel HMI in person.

The service is planned across three connected products:

- A web application for monitoring and managing sites.
- A React Native mobile application for access on phones.
- A Windows application that reads data from connected PLCs and sends it to the cloud service.

The web application is the first product focus. The first-release scope still needs to be defined.

The cloud database is TimescaleDB. The current data collection application is written in Python and reads PLC data using Modbus TCP. The exact data exchange format between the collector and backend is still under discussion.

## Who uses ArcadeOT

The project team operates as the **Master** level. A control-panel or industrial service provider uses ArcadeOT as a **Super Admin**, and provides the service to its plant-owner customers. A plant or site owner is an **Admin** and owns every site of their company. There are no staff accounts, custom roles or per-person access to manage: the company's people do not log in to the Windows app individually. Each site instead gets a **Site ID and password**, generated when the Admin creates the site, and the Windows application signs in to that site with them (see D022).

The role hierarchy is:

**Master → Super Admin → Admin**

## How customer sites are organized

A customer company can have multiple sites. Each site can have multiple PLCs, and each PLC can have multiple sensors. The number and types of sites, PLCs, and sensors can vary by customer and by site. Sensor examples include temperature, pressure, and gas-quality sensors; the setup is not limited to these types.

An Admin's responsibilities cover viewing readings and site health, managing sites and PLCs, and viewing a site's Windows-app credentials (hidden by default, shown in a popup after the Admin confirms their password).

## The problem and intended outcome

Today, a plant owner may need to visit a site to check readings on its control-panel HMI. This makes it difficult to keep track of site performance remotely. ArcadeOT is intended to make relevant readings and equipment performance available through the web and mobile applications, using data collected from the site's PLCs.

## Project responsibilities

The project is being developed by two collaborators. The backend and IoT work—including the Windows data-collection application—is handled by the user's friend. The user is responsible for the web application and React Native mobile application.

## Insights from this discussion

- Remote access to plant readings is the central customer need; reducing the need for on-site HMI checks is the product's main purpose.
- Customer structures and equipment counts must support different numbers of companies, sites, PLCs, and sensors.
- The service has a provider-to-customer hierarchy: the service provider manages plant-owner accounts, and plant owners manage their own staff and roles.
- The web and mobile apps depend on the separate PLC collection and cloud backend work to make monitoring data available.
- The web application is the first product focus; the first-release scope is the next topic to define.
- Admin capabilities should cover monitoring readings and site health, managing sites and PLCs, and managing staff and roles.
