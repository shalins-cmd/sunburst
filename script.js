dscc.subscribeToData(draw, { transform: dscc.objectTransform });

function draw(data) {
  const width = 500;
  const radius = width / 2;

  d3.select("#chart").html("");

  const svg = d3.select("#chart")
    .append("svg")
    .attr("width", width)
    .attr("height", width)
    .append("g")
    .attr("transform", `translate(${radius},${radius})`);

  const rows = data.tables.DEFAULT;

  // Convert flat data → hierarchy
  const root = { name: "root", children: [] };

  rows.forEach(row => {
    const l1 = row.dimensionValues[0].value;
    const l2 = row.dimensionValues[1]?.value;
    const l3 = row.dimensionValues[2]?.value;
    const val = +row.metricValues[0].value;

    let level1 = root.children.find(d => d.name === l1);
    if (!level1) {
      level1 = { name: l1, children: [] };
      root.children.push(level1);
    }

    let level2 = level1.children.find(d => d.name === l2);
    if (!level2) {
      level2 = { name: l2, children: [] };
      level1.children.push(level2);
    }

    level2.children.push({ name: l3, value: val });
  });

  const hierarchy = d3.hierarchy(root)
    .sum(d => d.value);

  const partition = d3.partition()
    .size([2 * Math.PI, radius]);

  partition(hierarchy);

  const arc = d3.arc()
    .startAngle(d => d.x0)
    .endAngle(d => d.x1)
    .innerRadius(d => d.y0)
    .outerRadius(d => d.y1);

  const color = d3.scaleOrdinal(d3.schemeCategory10);

  const slices = svg.selectAll("path")
    .data(hierarchy.descendants().filter(d => d.depth))
    .enter()
    .append("path")
    .attr("d", arc)
    .style("fill", d => color((d.children ? d : d.parent).data.name));

  // 🔥 LABELS (always visible)
  svg.selectAll("text")
    .data(hierarchy.descendants().filter(d => d.depth))
    .enter()
    .append("text")
    .attr("transform", function(d) {
      const x = (d.x0 + d.x1) / 2 * 180 / Math.PI;
      const y = (d.y0 + d.y1) / 2;
      return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
    })
    .attr("dx", "-10")
    .attr("dy", ".5em")
    .text(d => d.data.name)
    .style("font-size", "10px");
}